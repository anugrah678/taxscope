import { DATA_SOURCE_METADATA, GST_DATASET } from '../data/gstDataset';
import type { DataSourceMetadata, MonthlyGstRecord } from '../types/tax';

/**
 * Data access boundary prepared for seamless migration to a FastAPI + MySQL backend.
 * To connect a live backend, set VITE_TAXSCOPE_API_URL and replace the local fallback
 * branches with fetch calls targeting `/api/v1/gst/records` and `/api/v1/metadata`.
 */
export interface TaxscopeRepository {
  getRecords(): Promise<MonthlyGstRecord[]>;
  getMetadata(): Promise<DataSourceMetadata>;
}

export const localDemoRepository: TaxscopeRepository = {
  async getRecords() {
    // Minimal async boundary mirrors real REST latency semantics for clean loading states.
    return Promise.resolve(GST_DATASET);
  },
  async getMetadata() {
    return Promise.resolve(DATA_SOURCE_METADATA);
  },
};
