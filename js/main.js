(() => {
  "use strict";

  const root = document.documentElement;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const FUSO = "America/Sao_Paulo";

  const HORARIOS = {
    0: [11, 16],
    1: [11, 22],
    2: [11, 22],
    3: [11, 22],
    4: [11, 22],
    5: [11, 22],
    6: [11, 22]
  };

  const telas = {
    tablet: window.matchMedia("(min-width: 48em)"),
    desktop: window.matchMedia("(min-width: 64em)"),
    telao: window.matchMedia("(min-width: 90em)")
  };
  const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");

  const temGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const podeAnimar = () => typeof window.gsap !== "undefined" && !semMovimento.matches;

  const header = $("[data-header]");
  const toggle = $("[data-nav-toggle]");
  const nav = $("[data-nav]");
  const scrim = $("[data-nav-scrim]");
  const rotuloMenu = $("[data-nav-label]");

  const definirTela = () => {
    root.dataset.tela = telas.telao.matches ? "telao"
      : telas.desktop.matches ? "desktop"
      : telas.tablet.matches ? "tablet"
      : "celular";
    root.dataset.menu = telas.desktop.matches ? "barra" : "gaveta";
  };

  const medirHeader = () => {
    if (!header) return;
    root.style.setProperty("--altura-header", `${header.getBoundingClientRect().height}px`);
  };
  if (header && "ResizeObserver" in window) {
    new ResizeObserver(medirHeader).observe(header);
  }

  const ano = $("[data-year]");
  if (ano) ano.textContent = new Date().getFullYear();

  const agoraNaCozinha = () => {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: FUSO,
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23"
    }).formatToParts(new Date());
    const pegar = (tipo) => partes.find((p) => p.type === tipo).value;
    const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(pegar("weekday"));
    const hora = (Number(pegar("hour")) % 24) + Number(pegar("minute")) / 60;
    return { dia, hora };
  };

  const status = $("[data-status]");
  const atualizarStatus = () => {
    if (!status) return;
    const { dia, hora } = agoraNaCozinha();
    const [abre, fecha] = HORARIOS[dia];
    if (hora >= abre && hora < fecha) {
      status.dataset.aberto = "sim";
      status.textContent = `Cozinha aberta, recebendo pedidos até ${fecha}h`;
    } else {
      status.dataset.aberto = "nao";
      const hoje = hora < abre;
      const proximaAbertura = hoje ? abre : HORARIOS[(dia + 1) % 7][0];
      status.textContent = `Cozinha fechada, abrimos ${hoje ? "hoje" : "amanhã"} às ${proximaAbertura}h`;
    }
  };
  atualizarStatus();
  setInterval(atualizarStatus, 60 * 1000);

  if (header) {
    let esperando = false;
    const atualizar = () => {
      header.classList.toggle("rolado", window.scrollY > 40);
      esperando = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!esperando) {
          window.requestAnimationFrame(atualizar);
          esperando = true;
        }
      },
      { passive: true }
    );
    atualizar();
  }

  const menuAberto = () => toggle && toggle.getAttribute("aria-expanded") === "true";

  const definirMenu = (abrir, { devolverFoco = false } = {}) => {
    if (!toggle || !nav) return;
    const gaveta = root.dataset.menu === "gaveta";
    abrir = abrir && gaveta;

    toggle.setAttribute("aria-expanded", String(abrir));
    if (rotuloMenu) rotuloMenu.textContent = abrir ? "Fechar" : "Menu";
    nav.dataset.aberto = String(abrir);
    if (scrim) scrim.dataset.aberto = String(abrir);
    document.body.classList.toggle("menu-aberto", abrir);

    nav.inert = gaveta && !abrir;

    if (abrir && podeAnimar()) {
      gsap.fromTo(
        "[data-nav] li",
        { x: 24, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.45, stagger: 0.06, delay: 0.15, ease: "power2.out", clearProps: "transform,opacity" }
      );
    }
    if (!abrir && devolverFoco) toggle.focus();
  };

  if (toggle && nav) {
    toggle.addEventListener("click", () => definirMenu(!menuAberto()));
    if (scrim) scrim.addEventListener("click", () => definirMenu(false));

    nav.addEventListener("click", (evento) => {
      if (evento.target.closest("a")) definirMenu(false);
    });

    document.addEventListener("keydown", (evento) => {
      if (!menuAberto()) return;

      if (evento.key === "Escape") {
        definirMenu(false, { devolverFoco: true });
        return;
      }

      if (evento.key === "Tab") {
        const focaveis = [toggle, ...$$("a", nav)];
        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];
        if (evento.shiftKey && document.activeElement === primeiro) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primeiro.focus();
        }
      }
    });
  }

  const aoMudarTela = () => {
    definirTela();
    definirMenu(false);
    medirHeader();
  };
  Object.values(telas).forEach((consulta) => consulta.addEventListener("change", aoMudarTela));
  aoMudarTela();

  const listaSemana = $("[data-semana]");
  if (listaSemana) {
    const dias = $$("li", listaSemana).map((li) => ({
      curto: li.dataset.curto,
      nome: $("h3", li).textContent,
      prato: $(".semana-prato", li).textContent,
      obs: $(".semana-obs", li).textContent
    }));

    const hoje = agoraNaCozinha().dia;

    const barra = document.createElement("div");
    barra.className = "semana-dias";
    barra.setAttribute("role", "tablist");
    barra.setAttribute("aria-label", "Dias da semana");

    const painel = document.createElement("div");
    painel.className = "semana-painel";
    painel.id = "painel-semana";
    painel.setAttribute("role", "tabpanel");
    painel.tabIndex = 0;

    const abas = dias.map((dia, indice) => {
      const aba = document.createElement("button");
      aba.type = "button";
      aba.className = "semana-dia";
      aba.id = `dia-${indice}`;
      aba.setAttribute("role", "tab");
      aba.setAttribute("aria-controls", painel.id);
      aba.dataset.hoje = String(indice === hoje);
      aba.textContent = dia.curto;
      aba.addEventListener("click", () => escolherDia(indice, true));
      barra.append(aba);
      return aba;
    });

    const montarPainel = (dia) => {
      const nome = document.createElement("span");
      nome.className = "semana-dia-nome";
      nome.textContent = dia.nome;
      const titulo = document.createElement("h3");
      titulo.textContent = dia.prato;
      const obs = document.createElement("p");
      obs.textContent = dia.obs;
      painel.replaceChildren(nome, titulo, obs);
    };

    function escolherDia(indice, animar) {
      abas.forEach((aba, i) => {
        aba.setAttribute("aria-selected", String(i === indice));
        aba.tabIndex = i === indice ? 0 : -1;
      });
      painel.setAttribute("aria-labelledby", `dia-${indice}`);
      montarPainel(dias[indice]);
      if (animar && podeAnimar()) {
        gsap.from(painel.children, { y: 16, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power2.out" });
      }
    }

    barra.addEventListener("keydown", (evento) => {
      const atual = abas.findIndex((aba) => aba.getAttribute("aria-selected") === "true");
      let novo = null;
      if (evento.key === "ArrowRight") novo = (atual + 1) % abas.length;
      if (evento.key === "ArrowLeft") novo = (atual - 1 + abas.length) % abas.length;
      if (evento.key === "Home") novo = 0;
      if (evento.key === "End") novo = abas.length - 1;
      if (novo !== null) {
        evento.preventDefault();
        escolherDia(novo, true);
        abas[novo].focus();
      }
    });

    listaSemana.hidden = true;
    listaSemana.after(barra, painel);
    escolherDia(hoje, false);
  }

  if (!temGsap) {
    root.classList.remove("js");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  ScrollTrigger.config({ ignoreMobileResize: true });

  const dividirPalavras = (elemento) => {
    const texto = elemento.textContent.trim();
    elemento.setAttribute("aria-label", texto);
    elemento.textContent = "";
    texto.split(/\s+/).forEach((palavra, indice, todas) => {
      const fora = document.createElement("span");
      fora.className = "palavra";
      fora.setAttribute("aria-hidden", "true");
      const dentro = document.createElement("span");
      dentro.className = "palavra-texto";
      dentro.textContent = palavra;
      fora.append(dentro);
      elemento.append(fora);
      if (indice < todas.length - 1) elemento.append(document.createTextNode(" "));
    });
    return $$(".palavra-texto", elemento);
  };

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {

    const titulo = $("[data-hero-title]");
    const palavras = titulo ? dividirPalavras(titulo) : [];
    if (titulo) gsap.set(titulo, { visibility: "visible" });

    gsap
      .timeline({ defaults: { ease: "power3.out" } })
      .from(header, { yPercent: -100, duration: 0.7, clearProps: "transform" })
      .fromTo(palavras, { yPercent: 115 }, { yPercent: 0, duration: 0.9, stagger: 0.06 }, "-=0.35")
      .fromTo('[data-hero="fade"]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.12 }, "-=0.8")
      .fromTo("[data-hero-moldura]", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "power4.inOut" }, 0.15)
      .fromTo("[data-hero-img]", { scale: 1.35 }, { scale: 1.12, duration: 1.6 }, 0.15)
      .fromTo('[data-hero="selo"]', { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.8, ease: "back.out(1.7)" }, "-=0.6");

    gsap.to('[data-hero="selo"]', {
      y: -10,
      duration: 2.2,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: 2.2
    });

    ScrollTrigger.batch("[data-reveal]", {
      start: "top 88%",
      once: true,
      onEnter: (lote) =>
        gsap.fromTo(
          lote,
          { opacity: 0, y: 32 },
          { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.12 }
        )
    });

    ScrollTrigger.batch("[data-prato]", {
      start: "top 88%",
      once: true,
      onEnter: (cards) => {
        const fotos = cards.map((card) => $(".prato-foto", card));
        const imagens = cards.map((card) => $(".prato-foto img", card));
        const textos = cards.map((card) => $(".prato-info", card));
        gsap.fromTo(fotos, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, stagger: 0.12, ease: "power3.inOut" });
        gsap.fromTo(imagens, { scale: 1.25 }, { scale: 1, duration: 1.4, stagger: 0.12, ease: "power3.out" });
        gsap.fromTo(textos, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, delay: 0.35, ease: "power2.out" });
      }
    });

    $$("[data-stagger]").forEach((grupo) => {
      gsap.fromTo(
        grupo.children,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.15,
          scrollTrigger: { trigger: grupo, start: "top 85%", once: true }
        }
      );
    });

    const linha = $("[data-passos-linha]");
    if (linha) {
      gsap.fromTo(
        linha,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: ".passos-lista", start: "top 65%", end: "bottom 65%", scrub: true }
        }
      );
    }
    $$("[data-passo]").forEach((passo) => {
      ScrollTrigger.create({
        trigger: passo,
        start: "top 65%",
        toggleClass: { targets: passo, className: "ativo" }
      });
    });

    const seloCta = $("[data-cta-selo]");
    if (seloCta) {
      gsap
        .timeline({ scrollTrigger: { trigger: ".pedido-caixa", start: "top 80%", once: true } })
        .fromTo(
          seloCta,
          { rotation: -180, scale: 0.5, opacity: 0 },
          { rotation: 0, scale: 1, opacity: 1, duration: 1.1, ease: "back.out(1.4)" }
        )
        .to(seloCta, { rotation: 5, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1 });
    }
  });

  mm.add("(prefers-reduced-motion: no-preference) and (min-width: 64em)", () => {
    const hero = { trigger: ".hero", start: "top top", end: "bottom top" };

    gsap.to('[data-hero="selo"]', { yPercent: -25, ease: "none", scrollTrigger: { ...hero, scrub: 1 } });

    gsap.to("[data-hero-img]", { yPercent: 5, ease: "none", scrollTrigger: { ...hero, scrub: true } });

    gsap.fromTo(
      "[data-cozinha-tile]",
      { yPercent: -6 },
      { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".cozinha", start: "top bottom", end: "bottom top", scrub: true } }
    );
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
