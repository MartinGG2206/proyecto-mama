import { existsSync } from 'fs';
import { join } from 'path';

export function resolveUploadsRoot() {
  const apiUploadsPath = join(process.cwd(), 'apps', 'api', 'uploads');
  if (
    existsSync(join(process.cwd(), 'apps', 'api')) ||
    existsSync(apiUploadsPath)
  ) {
    return apiUploadsPath;
  }

  return join(process.cwd(), 'uploads');
}
