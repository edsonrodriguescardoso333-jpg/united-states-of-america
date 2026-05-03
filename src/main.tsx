import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// ============================================================================
// 1. INICIALIZAÇÃO DA RAIZ (REACT 18)
// ============================================================================
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// ============================================================================
// 2. MOTOR PWA: REGISTRO COM INTELIGÊNCIA DE AMBIENTE
// ============================================================================
/**
 * O Service Worker permite que o sistema funcione como um App nativo.
 * A verificação abaixo silencia erros no StackBlitz/WebContainer, garantindo
 * que o registro ocorra apenas em ambientes de produção com suporte a HTTPS.
 */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Detecta se o sistema está rodando em um simulador online limitado
    const isSimulatedEnv =
      window.location.hostname.includes('stackblitz') ||
      window.location.hostname.includes('webcontainer');

    if (!isSimulatedEnv) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log(
            '🛡️ Scholastic PWA: Motor ativado com sucesso em:',
            registration.scope
          );
        })
        .catch((error) => {
          console.error('⚠️ Scholastic PWA: Falha crítica no motor:', error);
        });
    } else {
      // Log informativo silenciando o alerta técnico do StackBlitz
      console.log(
        'ℹ️ Scholastic: Service Worker em standby (Simulação detectada).'
      );
    }
  });
}

// ============================================================================
// 3. IDENTIDADE DO TERMINAL
// ============================================================================
console.log(
  '%c SCHOLASTIC %c 2026-V16.9 %c',
  'background:#2563eb; color:#fff; font-weight:bold; padding: 2px 5px; border-radius: 3px 0 0 3px;',
  'background:#1e293b; color:#fff; font-weight:bold; padding: 2px 5px; border-radius: 0 3px 3px 0;',
  'background:transparent'
);
