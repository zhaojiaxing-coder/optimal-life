import { serve } from './static-server.mjs';
import path from 'node:path';
serve(() => path.resolve(process.cwd(), 'dist'));
