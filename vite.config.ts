import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repositoryName = process.env.GITHUB_ACTIONS === 'true'
  ? process.env.GITHUB_REPOSITORY?.split('/')[1]
  : undefined;

export default defineConfig({
  base: repositoryName ? `/${repositoryName}/` : '/',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 3000 },
});
