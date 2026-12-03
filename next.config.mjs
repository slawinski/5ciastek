import { withPayload } from '@payloadcms/next/withPayload';

// CSV is capped at 1 MiB and mappings at 1 MiB by the authenticated command.
// Leave bounded transport room for JSON escaping; parsing still enforces both.
export default withPayload({ experimental: { serverActions: { bodySizeLimit: '8mb' } } });
