/* =========================================================================
   carrossel.js — Carrossel em JavaScript puro (sem bibliotecas)
   - Troca automática (padrão 5,5 s) com barras de progresso
   - Pausa ao passar o mouse, ao focar com o teclado e pelo botão Pausar
   - Setas, indicadores rotulados, teclado (← →) e gesto de deslizar
   - Respeita prefers-reduced-motion (desativa a troca automática)
   ========================================================================= */
class Carrossel {
  constructor(raiz, { intervalo = 5500 } = {}) {
    this.raiz = raiz;
    this.slides = $$('.slide', raiz);
    this.indicadores = $$('.indicador', raiz);
    this.btnPausa = $('[data-car-pausa]', raiz);
    this.contador = $('.hero-contador', raiz);
    this.intervalo = intervalo;
    this.atual = 0;
    this.timer = null;
    this.pausadoUsuario = false;
    this.pausadoHover = false;
    this.semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    raiz.style.setProperty('--duracao', intervalo / 1000 + 's');
    if (this.semMovimento) { this.pausadoUsuario = true; this.indicadores.forEach(i => i.classList.add('sem-auto')); }
    this.eventos();
    this.ir(0);
  }
  eventos() {
    $('[data-car-ant]', this.raiz)?.addEventListener('click', () => this.ir(this.atual - 1));
    $('[data-car-prox]', this.raiz)?.addEventListener('click', () => this.ir(this.atual + 1));
    this.indicadores.forEach((b, i) => b.addEventListener('click', () => this.ir(i)));
    this.btnPausa?.addEventListener('click', () => { this.pausadoUsuario = !this.pausadoUsuario; this.atualizarPausa(); });
    // Pausa no hover e no foco por teclado
    this.raiz.addEventListener('mouseenter', () => { this.pausadoHover = true; this.atualizarPausa(); });
    this.raiz.addEventListener('mouseleave', () => { this.pausadoHover = false; this.atualizarPausa(); });
    this.raiz.addEventListener('focusin', () => { this.pausadoHover = true; this.atualizarPausa(); });
    this.raiz.addEventListener('focusout', e => { if (!this.raiz.contains(e.relatedTarget)) { this.pausadoHover = false; this.atualizarPausa(); } });
    this.raiz.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') this.ir(this.atual - 1);
      if (e.key === 'ArrowRight') this.ir(this.atual + 1);
    });
    // Deslizar com o dedo
    let x0 = null, y0 = null;
    this.raiz.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    this.raiz.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) this.ir(this.atual + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    // Pausa quando a aba não está visível
    document.addEventListener('visibilitychange', () => this.atualizarPausa());
  }
  ir(i) {
    const n = this.slides.length;
    this.atual = (i + n) % n;
    this.slides.forEach((s, j) => {
      const ativo = j === this.atual;
      s.classList.toggle('ativo', ativo);
      s.setAttribute('aria-hidden', !ativo);
      $$('a, button', s).forEach(el => { el.tabIndex = ativo ? 0 : -1; });
    });
    this.indicadores.forEach((b, j) => {
      b.classList.remove('ativo');
      b.setAttribute('aria-current', j === this.atual ? 'true' : 'false');
    });
    // força reflow para reiniciar a barra de progresso
    void this.raiz.offsetWidth;
    this.indicadores[this.atual]?.classList.add('ativo');
    if (this.contador) this.contador.textContent = `${String(this.atual + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    this.agendar();
  }
  pausado() { return this.pausadoUsuario || this.pausadoHover || document.hidden; }
  agendar() {
    clearTimeout(this.timer);
    if (this.pausado()) return;
    this.timer = setTimeout(() => this.ir(this.atual + 1), this.intervalo);
  }
  atualizarPausa() {
    const p = this.pausado();
    this.indicadores.forEach(b => b.classList.toggle('pausado', p));
    if (this.btnPausa) {
      this.btnPausa.setAttribute('aria-pressed', this.pausadoUsuario);
      this.btnPausa.setAttribute('aria-label', this.pausadoUsuario ? 'Retomar troca automática' : 'Pausar troca automática');
      this.btnPausa.innerHTML = icone(this.pausadoUsuario ? 'play' : 'pause');
      icones();
    }
    if (p) clearTimeout(this.timer);
    else { this.ir(this.atual); }
  }
}
