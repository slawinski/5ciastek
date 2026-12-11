import config from '@payload-config';
import '@payloadcms/next/css';
import { RootLayout, handleServerFunctions } from '@payloadcms/next/layouts';
import { notFound } from 'next/navigation';
import type { ServerFunctionClient } from 'payload';
import { isEditorialCollection, unfinishedFeaturesEnabled } from '@/features/release/scope';
import { importMap } from './admin/importMap.js';

const serverFunction: ServerFunctionClient = async (args) => {
  'use server';
  const { collectionSlug } = args.args;
  if (!unfinishedFeaturesEnabled() && collectionSlug !== undefined &&
    (typeof collectionSlug !== 'string' || !isEditorialCollection(collectionSlug))) notFound();
  return handleServerFunctions({ args: args.args, name: args.name, locale: args.locale, config, importMap });
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>{children}</RootLayout>;
}
