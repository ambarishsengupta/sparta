import { servePhoto } from '../../../lib/server/serve-photo';
import { thirdPartyImagePath } from '../../../lib/server/third-party-demo';

// Local demo only (2026-12-03). Serves one third-party brand photograph from the local 3Pimages folder when THIRD_PARTY_DEMO_IMAGE_ROOT is set; otherwise 404.
// It sits behind the proxy like every page. Only GET is exported. The slug is never logged.
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  return servePhoto(thirdPartyImagePath((await params).id));
}
