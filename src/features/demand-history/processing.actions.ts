'use server';

import { checkDemandAccess } from './access';

/** Authorizes this attempt without taking any source or selection data. */
export async function authorizeDemandProcessingAction() {
  return checkDemandAccess();
}
