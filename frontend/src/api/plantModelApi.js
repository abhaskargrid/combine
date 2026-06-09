import { request } from './client';

/** Fetch static plant/simtalk data from the backend. */
export const plantModelApi = {
  getPlantModel: () => request('/plant-model'),
  getSimTalk: () => request('/simtalk'),
};
