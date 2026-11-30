import './styles.css';
import { boot } from './app.js';
import { userConfig } from './module-config.js';

// El CRM arranca vacío. Los datos sintéticos se cargan desde el acceso oculto
// del pie de la barra lateral o con Alt+Shift+D, y siempre piden clave.
// El piloto migra el esquema comercial v4 → v5 al arrancar, sin aviso, y
// conserva el respaldo `crmBackup:v4`. Las pruebas usan el modo 'prompt'.
boot({ ...userConfig, commercialMigration: 'auto' });
