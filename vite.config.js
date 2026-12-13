import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => ({
  optimizeDeps: { entries: ['index.html'] },
  plugins: [react(), tailwindcss(), ...(mode==='production'?[{
    name:'exclude-web-test-data',
    generateBundle(_options,bundle){
      for(const chunk of Object.values(bundle)){
        if(chunk.type!=='chunk')continue;
        const forbidden=Object.keys(chunk.modules).find(id=>/\/src\/lib\/(?:web-demo-data|local-client|supabase\.local|supabase\.auth-local)\.js$/.test(id.replaceAll('\\','/')));
        if(forbidden)this.error('El paquete de producción incluye un módulo de pruebas locales: '+forbidden);
      }
    },
  }]:[]), ...(['localtest','localauth'].includes(mode) ? [{
    name: 'exclude-remote-supabase',
    generateBundle() {
      const remote = [...this.getModuleIds()].some(id => /\/src\/(?:lib\/)?supabase\.js$/.test(id.replaceAll('\\', '/')) || (mode==='localtest'&&/\/node_modules\/@supabase\//.test(id.replaceAll('\\', '/'))))
      if (remote) this.error('El bundle local incluyo el cliente remoto de Supabase')
    },
  }] : [])],
  resolve: ['localtest','localauth'].includes(mode) ? { alias: [
    { find: /^(?:\.\.?\/)+(?:lib\/)?supabase(?:\.js)?$/, replacement: fileURLToPath(new URL(mode==='localauth'?'./src/lib/supabase.auth-local.js':'./src/lib/supabase.local.js', import.meta.url)) },
  ] } : {},
}))
