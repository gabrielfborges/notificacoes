import { createApp } from './adapters/inbound/http/app.js';
import { createInMemoryCompositionRoot } from './memory-composition-root.js';

const dependencies = createInMemoryCompositionRoot();
const app = createApp(dependencies);

app.listen(3007, () => {
  console.log(
    'Aplicação em memória rodando em http://localhost:3007'
  );
});