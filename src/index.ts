import { createApp } from './adapters/inbound/http/app.js';
import { createCompositionRoot } from './composition-root.js';

const dependencies = createCompositionRoot();
const app = createApp(dependencies);

app.listen(dependencies.port, () => {
  console.log(
    `Aula 07 - notificações rodando em http://localhost:${dependencies.port}`
  );
});