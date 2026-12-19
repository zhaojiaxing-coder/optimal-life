import { serve } from './static-server.ts';
import path from 'node:path';

serve(() => path.resolve(process.cwd(), 'apps/magazine/dist'));
