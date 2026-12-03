import { hmImagePath } from '../../../lib/server/hm-demo';
import { servePhoto } from '../../../lib/server/serve-photo';

// WO-0121: local demo only. Serves one H&M product photograph from the local folder when HM_DEMO_IMAGE_ROOT is set; otherwise 404.
// It sits behind the proxy like every page. Only GET is exported. The id is never logged. The read itself is lib/server/serve-photo.ts.
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  return servePhoto(hmImagePath((await params).id));
}
