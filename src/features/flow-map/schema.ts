import { z } from 'zod';
import { instantSchema as sharedInstantSchema, intervalSchema, quantitySchema } from '../investment-scenarios/values';
import { quantityText } from '../stock-inventory/quantity';

export const FLOW_MAP_LIMITS = { bytes: 1024 * 1024, depth: 16, nodes: 64, edges: 128, batches: 16, events: 5000, intervalMs: 31 * 86400000 } as const;
const id = z.string().max(120).regex(/^sim:map:[A-Za-z0-9._:-]+$/);
const label = z.string().min(1).max(2000);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const decimal = z.string().max(40).regex(/^\d+(?:\.\d{1,3})?$/);
const minutes = decimal;
const instantSchema = sharedInstantSchema.refine(value => Number.isFinite(Date.parse(value)), 'Niepoprawny czas lub offset.');

/** Raw kg has six decimals; shared investment input's three-kg-decimal limit is not this API. */
export const flowMapQuantitySchema = z.strictObject({ value: z.string().max(36).regex(/^\d+(?:\.\d+)?$/), unit: z.enum(['g', 'kg', 'piece']) })
  .superRefine((raw, ctx) => {
    const precision = raw.unit === 'kg' ? 6 : raw.unit === 'g' ? 3 : 0;
    if ((raw.value.split('.')[1]?.length ?? 0) > precision) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Niedozwolona precyzja ilości.' });
  }).transform(raw => {
    const [whole, fraction = ''] = raw.value.split('.');
    const scaled = raw.unit === 'kg' ? BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0')) : BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
    const normalized = quantitySchema.parse({ value: quantityText(scaled), unit: raw.unit === 'kg' ? 'g' : raw.unit });
    return { ...normalized, raw };
  });
const amount = z.union([flowMapQuantitySchema, z.strictObject({ value: z.string().max(36).regex(/^\d+$/), unit: z.literal('person') }).transform(raw => ({ ...raw, raw }))]);
const conversion = z.strictObject({ from: flowMapQuantitySchema, to: flowMapQuantitySchema, source: label }).refine(c => c.from.value !== '0' && c.to.value !== '0' && c.from.unit !== c.to.unit, 'Konwersja wymaga dodatnich podstaw różnych jednostek i źródła.');
const qualification = z.strictObject({ identity: id, domain: z.enum(['people', 'machines', 'technology', 'materials', 'finance']), code: label, reason: label });
const endpoint = z.strictObject({ partId: id, nodeId: id });
const envelope = { schemaVersion: z.literal(1), eventId: id, scenarioId: id, batchId: id, occurredAt: instantSchema, recordedAt: instantSchema, sequence: z.number().int().positive().max(Number.MAX_SAFE_INTEGER), source: z.literal('simulation'), actorId: id.optional() };
const activityEnvelope = { ...envelope, activityRunId: id };
const movement = { from: endpoint, to: endpoint, quantity: flowMapQuantitySchema, measurementWindow: intervalSchema.optional() };
export const flowMapEventSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...envelope, type: z.literal('batch_created'), payload: z.strictObject({ parts: z.array(z.strictObject({ ...endpoint.shape, quantity: flowMapQuantitySchema.optional() })) }) }),
  z.strictObject({ ...activityEnvelope, type: z.literal('activity_started'), payload: z.strictObject({ operationId: id, parentActivityRunId: id.optional(), workerCount: count.optional() }) }),
  z.strictObject({ ...activityEnvelope, type: z.literal('activity_completed'), payload: z.strictObject({}) }),
  z.strictObject({ ...activityEnvelope, type: z.literal('worker_count_changed'), payload: z.strictObject({ workerCount: count }) }),
  z.strictObject({ ...envelope, type: z.literal('quantity_moved'), payload: z.strictObject(movement) }),
  z.strictObject({ ...envelope, type: z.literal('loss_recorded'), payload: z.strictObject({ ...movement, reason: label }) }),
  z.strictObject({ ...activityEnvelope, type: z.literal('resource_reserved'), payload: z.strictObject({ reservationId: id, resourceId: id, quantity: amount.optional(), conversion: conversion.optional() }) }),
  z.strictObject({ ...activityEnvelope, type: z.literal('resource_released'), payload: z.strictObject({ reservationId: id, resourceId: id }) }),
]);
export const flowMapFixtureSchema = z.strictObject({
  schemaVersion: z.literal(1), id, scenarioId: id, source: z.literal('simulation'), generatorVersion: z.literal('map-v1'), layoutVersion: z.literal(1), layoutTemplate: z.enum(['rows-v1', 'columns-v1']).optional(), seed: z.number().int().min(0).max(4294967295), interval: intervalSchema,
  topology: z.strictObject({ version: z.literal(1), zones: z.array(z.strictObject({ id, label, order: count })).min(1),
    nodes: z.array(z.strictObject({ id, label, zoneId: id, kind: z.enum(['source', 'stage', 'sink', 'waste']) })).min(1).max(FLOW_MAP_LIMITS.nodes),
    edges: z.array(z.strictObject({ id, from: id, to: id, label: label.optional() })).max(FLOW_MAP_LIMITS.edges) }),
  products: z.array(z.strictObject({ id, label })),
  recipes: z.array(z.strictObject({ id, label, productId: id })),
  shifts: z.array(z.strictObject({ id, label, start: instantSchema, end: instantSchema })),
  batches: z.array(z.strictObject({ id, label, productId: id, recipeId: id, plannedPieces: count.optional(), shiftId: id.optional() })).max(FLOW_MAP_LIMITS.batches),
  parts: z.array(z.strictObject({ id, batchId: id, label, parentPartIds: z.array(id) })),
  resources: z.array(z.strictObject({ id, label, kind: z.enum(['role', 'equipment']), capacity: amount.optional(), availability: z.array(intervalSchema).optional() })),
  operations: z.array(z.strictObject({ id, label, batchId: id, nodeId: id, activityType: z.enum(['phase', 'task']), kind: z.enum(['active', 'passive', 'auxiliary']), parentOperationId: id.optional(), sharedWorkId: id.optional(), predecessors: z.array(id), requestedStart: instantSchema, readyBy: instantSchema.optional(), expectedDurationMinutes: minutes.optional(), waitWindowMinutes: minutes.optional(), workerCount: count.optional(),
    demands: z.array(z.strictObject({ resourceId: id, quantity: amount.optional(), conversion: conversion.optional() })) })),
  sharedWork: z.array(z.strictObject({ id, label, start: instantSchema, end: instantSchema, workerCount: count, allocations: z.array(z.strictObject({ batchId: id, share: z.string().max(20).regex(/^(?:0(?:\.\d{1,9})?|1(?:\.0{1,9})?)$/) })).optional() })).optional(),
  qualifications: z.array(qualification).optional(),
  events: z.array(flowMapEventSchema).max(FLOW_MAP_LIMITS.events),
});

export type FlowMapFixtureInput = z.input<typeof flowMapFixtureSchema>;
export type FlowMapFixture = z.output<typeof flowMapFixtureSchema>;
export type FlowMapEvent = FlowMapFixture['events'][number];
export type FlowMapQuantity = z.output<typeof flowMapQuantitySchema>;
export type FlowMapTopology = FlowMapFixture['topology'];
export type FlowMapNode = FlowMapTopology['nodes'][number];
export type FlowMapOperation = FlowMapFixture['operations'][number];
export type FlowMapResource = FlowMapFixture['resources'][number];
export type FlowMapQualification = z.infer<typeof qualification>;
declare const validated: unique symbol;
/** Only validation.ts creates this brand after structural AND history validation. */
export type ValidatedFlowMapFixture = FlowMapFixture & { readonly [validated]: true };
