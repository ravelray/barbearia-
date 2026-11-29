// A atualização entre aparelhos é coordenada pela API em js/app.js.
// Este arquivo mantém o ponto de integração legado sem persistir dados de demonstração.
(function(){
  window.YPTempoReal = {
    publicar(tipo, dados={}) { try { window.dispatchEvent(new CustomEvent('yp:atualizado',{detail:{tipo,dados}})); } catch(e) {} },
    aoAtualizar(callback) { window.addEventListener('yp:atualizado', e => callback(e.detail||{})); },
  };
})();
