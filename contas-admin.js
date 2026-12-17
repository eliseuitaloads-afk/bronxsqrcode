/* Contas de clientes dentro do /admin (Bronxs Qr Code).
   Usa a senha de admin que o painel já guarda (senhaAdmin) e a Edge Function admin-contas. */
(function () {
  var FN = 'https://ztxbobnaoxbmoyqulygr.supabase.co/functions/v1/admin-contas';
  var KEY = 'sb_publishable_lL92NtC3RReVWG7OrbwmGw_fV8J9HVG';
  var ERROS = {
    senha_admin: 'Senha do administrador incorreta. Saia e entre de novo.',
    email_invalido: 'E-mail inválido.',
    senha_curta: 'A senha precisa ter pelo menos 8 caracteres.',
    email_existe: 'Já existe uma conta com esse e-mail.',
    falha_criar: 'Não foi possível criar a conta.',
    falha: 'Não foi possível concluir a ação.',
    interno: 'Erro interno. Tente de novo.'
  };

  var dash = document.getElementById('adm-dash');
  if (!dash) return;

  var card = document.createElement('div');
  card.className = 'card';
  card.id = 'contas-card';
  card.innerHTML =
    '<h2>Contas de clientes</h2>' +
    '<p class="small" style="margin:-6px 0 14px;opacity:.75">Só você cria contas aqui. O cliente entra em <b class="mono">/login.html</b> com e-mail e senha.</p>' +
    '<div class="msg hidden" id="c-msg"></div>' +
    '<form id="form-conta" novalidate>' +
      '<div class="row">' +
        '<div class="field"><label for="c-email">E-mail do cliente</label><input id="c-email" type="email" autocomplete="off"></div>' +
        '<div class="field"><label for="c-senha">Senha (mín. 8 caracteres)</label><input id="c-senha" type="text" autocomplete="off"></div>' +
      '</div>' +
      '<div class="field"><label for="c-codigos">Códigos das plaquinhas dele (opcional, separe por vírgula)</label>' +
        '<input id="c-codigos" type="text" placeholder="Ex.: ABC123, ABC124" autocomplete="off"></div>' +
      '<button class="btn" type="submit" id="c-btn">Criar conta</button>' +
    '</form>' +
    '<h2 style="margin:22px 0 6px">Apagar dados de uma plaquinha (testes)</h2>' +
    '<p class="small" style="margin:0 0 10px;opacity:.75">Apaga nome, empresa, WhatsApp e link, e zera as leituras. A plaquinha volta para "livre". O código e o PIN continuam.</p>' +
    '<div class="row"><div class="field"><input id="c-limpar-cod" type="text" placeholder="Código, ex.: PLQ-008" autocomplete="off"></div>' +
    '<button class="btn sec sm" type="button" id="c-limpar-btn" style="flex:0 0 auto;align-self:flex-start">Apagar dados</button></div>' +
    '<div class="msg hidden" id="c-limpar-msg"></div>' +
    '<h2 style="margin:22px 0 10px">Contas criadas</h2>' +
    '<div id="c-lista" class="small"></div>';

  var stats = dash.querySelector('.stats');
  if (stats && stats.parentNode) stats.parentNode.insertBefore(card, stats.nextSibling);
  else dash.insertBefore(card, dash.firstChild);

  function q(id) { return document.getElementById(id); }
  function aviso(texto, tipo) {
    var m = q('c-msg');
    m.textContent = texto;
    m.className = 'msg ' + (tipo || 'err');
  }
  function senha() { return (typeof senhaAdmin !== 'undefined' && senhaAdmin) ? senhaAdmin : ''; }

  function chamar(acao, dados) {
    var corpo = { acao: acao, senha: senha() };
    for (var k in dados) corpo[k] = dados[k];
    return fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify(corpo)
    }).then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, erro: 'interno' }; });
  }
  function txtErro(j) { return ERROS[j.erro] || 'Erro inesperado.'; }
  function codigos(s) { return String(s || '').split(/[\s,;]+/).filter(Boolean); }

  function botao(txt, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn sec sm'; b.textContent = txt;
    b.onclick = fn;
    return b;
  }

  function desenhar(contas) {
    var box = q('c-lista');
    box.textContent = '';
    if (!contas.length) { box.textContent = 'Nenhuma conta criada ainda.'; return; }
    contas.forEach(function (c) {
      var d = document.createElement('div');
      d.style.cssText = 'border-top:1px solid #e6e1d6;padding:12px 0';
      var t = document.createElement('div');
      var b = document.createElement('b'); b.textContent = c.email; t.appendChild(b);
      if (c.desativada) {
        var o = document.createElement('span');
        o.style.cssText = 'color:#c62828;font-weight:600';
        o.textContent = ' · desativada';
        t.appendChild(o);
      }
      var m = document.createElement('div');
      m.style.cssText = 'opacity:.75;margin:2px 0 8px';
      var ult = c.ultimo_login ? new Date(c.ultimo_login).toLocaleString('pt-BR') : 'nunca entrou';
      m.textContent = 'Plaquinhas: ' + (c.plaquinhas.length ? c.plaquinhas.join(', ') : 'nenhuma') + ' · último login: ' + ult;
      var a = document.createElement('div');
      a.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
      a.appendChild(botao('Ligar plaquinhas', function () {
        var v = prompt('Códigos das plaquinhas (separe por vírgula):');
        if (!v) return;
        chamar('vincular', { user_id: c.user_id, codigos: codigos(v) }).then(function (j) {
          if (j.ok) { aviso(j.vinculadas + ' plaquinha(s) ligada(s).', 'ok'); carregar(); }
          else aviso(txtErro(j));
        });
      }));
      a.appendChild(botao('Nova senha', function () {
        var v = prompt('Nova senha para ' + c.email + ' (mín. 8 caracteres):');
        if (!v) return;
        chamar('redefinir_senha', { user_id: c.user_id, nova_senha: v }).then(function (j) {
          if (j.ok) aviso('Senha alterada.', 'ok'); else aviso(txtErro(j));
        });
      }));
      a.appendChild(botao(c.desativada ? 'Reativar' : 'Desativar', function () {
        if (!c.desativada && !confirm('Desativar o acesso de ' + c.email + '?')) return;
        chamar(c.desativada ? 'reativar' : 'desativar', { user_id: c.user_id }).then(function (j) {
          if (j.ok) carregar(); else aviso(txtErro(j));
        });
      }));
      d.appendChild(t); d.appendChild(m); d.appendChild(a);
      box.appendChild(d);
    });
  }

  function carregar() {
    if (!senha()) return;
    chamar('listar', {}).then(function (j) {
      if (j.ok) desenhar(j.contas); else aviso(txtErro(j));
    });
  }

  q('form-conta').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = q('c-email').value.trim(), pass = q('c-senha').value;
    var btn = q('c-btn');
    if (!email || !pass) { aviso('Preencha o e-mail e a senha.'); return; }
    btn.disabled = true; btn.textContent = 'Aguarde…';
    chamar('criar', { email: email, senha_cliente: pass, codigos: codigos(q('c-codigos').value) }).then(function (j) {
      btn.disabled = false; btn.textContent = 'Criar conta';
      if (!j.ok) { aviso(txtErro(j)); return; }
      aviso('Conta criada para ' + j.email + (j.vinculadas ? ' · ' + j.vinculadas + ' plaquinha(s) ligada(s)' : '') +
            '. Envie o e-mail e a senha ao cliente.', 'ok');
      q('c-email').value = ''; q('c-senha').value = ''; q('c-codigos').value = '';
      carregar();
    });
  });

  q('c-limpar-btn').addEventListener('click', function () {
    var cod = q('c-limpar-cod').value.trim().toUpperCase();
    var m = q('c-limpar-msg');
    function av(t, tipo) { m.textContent = t; m.className = 'msg ' + (tipo || 'err'); }
    if (!cod) { av('Digite o código da plaquinha.'); return; }
    if (!confirm('Apagar os dados do cliente da ' + cod + '?\n\nApaga nome, empresa, WhatsApp e link, e zera as leituras. A plaquinha volta para "livre" e o QR passa a mostrar a tela de ativação. O PIN continua o mesmo.')) return;
    var btn = q('c-limpar-btn'); btn.disabled = true;
    fetch('https://ztxbobnaoxbmoyqulygr.supabase.co/rest/v1/rpc/admin_limpar_plaquinha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify({ p_senha: senha(), p_codigo: cod })
    }).then(function (r) { return r.json(); }).then(function (j) {
      btn.disabled = false;
      if (j && j.ok) {
        av('Dados da ' + j.codigo + ' apagados.', 'ok');
        q('c-limpar-cod').value = '';
        if (typeof recarregarLista === 'function') { try { recarregarLista(); } catch (e) {} }
      } else if (j && j.erro === 'inexistente') av('Esse código não existe.');
      else if (j && j.erro === 'senha_admin') av(ERROS.senha_admin);
      else av('Não foi possível apagar.');
    }).catch(function () { btn.disabled = false; av('Não foi possível apagar.'); });
  });

  // Carrega a lista assim que o painel aparece (depois do login do admin)
  var obs = new MutationObserver(function () {
    if (!dash.classList.contains('hidden')) carregar();
  });
  obs.observe(dash, { attributes: true, attributeFilter: ['class'] });
  if (!dash.classList.contains('hidden')) carregar();
})();
