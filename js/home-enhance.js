/* Dhami Group - Home page enhancement (add-on).
   Remove the <script> line for this file to go back to the old home page. */
(function () {
    if (window.__hxLoaded) return;
    window.__hxLoaded = true;

    // ---------- translation helpers ----------
    // Text of the current language for a key (falls back to English / the given default)
    function tr(key, fallback) {
        if (typeof translations === 'undefined') return fallback;
        var l = window.__lang || 'en';
        return (translations[l] && translations[l][key]) || (translations.en && translations.en[key]) || fallback;
    }
    // English text -> translation key (keys starting with hx_ win when two keys share the same English text)
    function buildRev() {
        if (typeof translations === 'undefined' || !translations.en) return null;
        var en = translations.en, rev = {};
        Object.keys(en).forEach(function (k) {
            if (k.indexOf('hx_') !== 0 && typeof en[k] === 'string' && !/[<&]/.test(en[k])) rev[en[k]] = rev[en[k]] || k;
        });
        Object.keys(en).forEach(function (k) { if (k.indexOf('hx_') === 0) rev[en[k]] = k; });
        return rev;
    }
    function applyLang() {
        if (window.__lang && window.__lang !== 'en' && typeof window.changeLanguage === 'function') window.changeLanguage(window.__lang);
    }
    // Adds data-i18n to every text in "root" whose English text has a translation key
    function annotate(root) {
        var rev = window.__hxRev || (window.__hxRev = buildRev());
        if (!rev || !root) return;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(function (n) {
            var p = n.parentNode, txt = n.nodeValue.trim();
            if (!txt || !p || !rev[txt] || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return;
            if (p.hasAttribute && p.hasAttribute('data-i18n')) return;
            if (p.childNodes.length === 1) { p.setAttribute('data-i18n', rev[txt]); return; }   // only text inside: mark the parent
            var sp = document.createElement('span');                                           // text next to an icon: wrap it
            sp.setAttribute('data-i18n', rev[txt]);
            sp.textContent = txt;
            var lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
            var frag = document.createDocumentFragment();
            if (lead) frag.appendChild(document.createTextNode(lead));
            frag.appendChild(sp);
            if (trail) frag.appendChild(document.createTextNode(trail));
            p.replaceChild(frag, n);
        });
        applyLang();
    }

    var css = `
    :root{--hx-bg:#f4faf6;--hx-alt:#fff;--hx-card:#fff;--hx-text:#1f2d27;--hx-muted:#5d6b64;--hx-line:#dbe8e0;
          --hx-p:var(--primary-color,#1b8a4f);--hx-ph:var(--primary-hover,#0d5c34);--hx-a:var(--accent-color,#056664)}
    body.dark-mode{--hx-bg:#0f1714;--hx-alt:#131d19;--hx-card:#1a2621;--hx-text:#e8f1ec;--hx-muted:#9bb0a5;--hx-line:#2a3a33}
    .hx-sec{position:relative;padding:70px 6%;overflow:hidden;background:var(--hx-bg);color:var(--hx-text);font-family:'Poppins',sans-serif;box-sizing:border-box}
    .hx-sec.alt{background:var(--hx-alt)}
    .hx-title{text-align:center;font-size:clamp(24px,3.2vw,36px);font-weight:700;margin:0 0 8px;background:linear-gradient(90deg,var(--hx-ph),var(--hx-p),var(--hx-a),var(--hx-ph));background-size:300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:var(--hx-ph);animation:hxGrad 7s linear infinite}
    @keyframes hxGrad{to{background-position:300% 0}}
    body.dark-mode .hx-title{color:var(--hx-p)}
    .hx-title:after{content:"";display:block;width:70px;height:4px;border-radius:4px;background:linear-gradient(90deg,var(--hx-p),var(--hx-a));margin:12px auto 0}
    .hx-sub{text-align:center;color:var(--hx-muted);max-width:680px;margin:14px auto 40px;font-size:15px;line-height:1.6}
    .hx-blob{position:absolute;border-radius:50%;filter:blur(70px);opacity:.22;background:var(--hx-p);animation:hxFloat 12s ease-in-out infinite;pointer-events:none}
    @keyframes hxFloat{50%{transform:translate(30px,-30px) scale(1.12)}}
    .hx-reveal{opacity:0;transform:translateY(30px);transition:opacity .7s ease,transform .7s ease}
    .hx-reveal.l{transform:translateX(-60px)}.hx-reveal.r{transform:translateX(60px)}.hx-reveal.z{transform:scale(.8)}
    .hx-reveal.in{opacity:1;transform:none}
    .hx-grid{display:grid;gap:22px;position:relative;z-index:1}
    .hx-card{background:var(--hx-card);border:1px solid var(--hx-line);border-radius:16px;padding:26px 22px;position:relative;overflow:hidden;transition:transform .3s,box-shadow .3s;box-shadow:0 4px 14px rgba(0,0,0,.05)}
    .hx-card:before{content:"";position:absolute;left:0;top:0;right:0;height:4px;background:linear-gradient(90deg,var(--hx-p),var(--hx-a))}
    .hx-card:hover{transform:translateY(-8px);box-shadow:0 18px 34px rgba(0,0,0,.14)}
    .hx-ico{width:58px;height:58px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:26px;color:#fff;background:linear-gradient(135deg,var(--hx-p),var(--hx-a));margin-bottom:14px;box-shadow:0 8px 18px rgba(0,0,0,.18)}
    .hx-card h3{margin:0 0 8px;font-size:18px;color:var(--hx-text)}
    .hx-card p{margin:0 0 14px;font-size:13.5px;line-height:1.6;color:var(--hx-muted)}
    .hx-link{font-size:13px;font-weight:600;color:var(--hx-p);cursor:pointer;text-decoration:none}
    .hx-link:hover{text-decoration:underline}

    /* hero buttons */
    .hx-cta-row{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-top:26px}
    .hx-btn{border:none;border-radius:50px;padding:13px 28px;font-size:14.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:transform .25s,box-shadow .25s;text-decoration:none;display:inline-flex;align-items:center;gap:8px}
    .hx-btn:hover{transform:translateY(-3px)}
    .hx-btn.pri{background:linear-gradient(135deg,var(--hx-p),var(--hx-a));color:#fff;box-shadow:0 10px 24px rgba(0,0,0,.25)}
    .hx-btn.ghost{background:rgba(255,255,255,.92);color:var(--hx-ph);box-shadow:0 6px 16px rgba(0,0,0,.15)}

    /* stats */
    .hx-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
    .hx-stat{background:var(--hx-card);border:1px solid var(--hx-line);border-radius:18px;padding:22px 14px;text-align:center;box-shadow:0 14px 32px rgba(0,0,0,.12)}
    .hx-stat i{font-size:22px;color:var(--hx-p);margin-bottom:6px}
    .hx-stat b{display:block;font-size:34px;font-weight:700;color:var(--hx-ph)}
    body.dark-mode .hx-stat b{color:var(--hx-p)}
    .hx-stat span{font-size:13px;color:var(--hx-muted)}

    /* services */
    .hx-services{grid-template-columns:repeat(3,1fr)}

    /* dashboard showcase */
    .hx-show{display:grid;grid-template-columns:1fr 1.1fr;gap:44px;align-items:center;position:relative;z-index:1}
    .hx-show h2{font-size:clamp(24px,3vw,34px);margin:0 0 14px;color:var(--hx-ph)}
    body.dark-mode .hx-show h2{color:var(--hx-p)}
    .hx-show p{color:var(--hx-muted);line-height:1.7;font-size:14.5px}
    .hx-checks{list-style:none;padding:0;margin:18px 0 24px}
    .hx-checks li{padding:7px 0 7px 32px;position:relative;font-size:14px}
    .hx-checks li:before{content:"\\2713";font-weight:700;position:absolute;left:0;top:7px;width:22px;height:22px;border-radius:50%;background:var(--hx-p);color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center}
    .hx-dash{background:var(--hx-card);border:1px solid var(--hx-line);border-radius:20px;padding:18px;box-shadow:0 24px 50px rgba(0,0,0,.18);position:relative}
    .hx-dash svg{width:100%;height:auto;display:block}
    .hx-bar{transform-box:fill-box;transform-origin:bottom;animation:hxBar 2.6s ease-in-out infinite alternate}
    @keyframes hxBar{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
    .hx-line{stroke-dasharray:600;stroke-dashoffset:600;animation:hxDraw 3.2s ease-in-out infinite alternate}
    @keyframes hxDraw{to{stroke-dashoffset:0}}
    .hx-float{position:absolute;background:var(--hx-card);border:1px solid var(--hx-line);border-radius:12px;padding:9px 14px;font-size:12px;font-weight:600;box-shadow:0 10px 24px rgba(0,0,0,.18);display:flex;align-items:center;gap:8px;animation:hxBob 4s ease-in-out infinite;color:var(--hx-text)}
    .hx-float i{color:var(--hx-p)}
    .hx-float.f1{top:-14px;right:20px}.hx-float.f2{bottom:-14px;left:24px;animation-delay:1.2s}
    @keyframes hxBob{50%{transform:translateY(-8px)}}

    /* process */
    .hx-steps{grid-template-columns:repeat(4,1fr)}
    .hx-step{text-align:center;position:relative;padding:0 8px}
    .hx-step .n{width:64px;height:64px;border-radius:50%;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:24px;color:#fff;background:linear-gradient(135deg,var(--hx-p),var(--hx-a));box-shadow:0 0 0 8px rgba(127,127,127,.12);position:relative;z-index:1}
    .hx-step:not(:last-child):after{content:"";position:absolute;top:31px;left:calc(50% + 40px);right:calc(-50% + 40px);border-top:3px dashed var(--hx-line)}
    .hx-step h4{margin:0 0 6px;font-size:16px;color:var(--hx-text)}
    .hx-step p{margin:0;font-size:13px;color:var(--hx-muted);line-height:1.55}

    /* marquee */
    .hx-marq{overflow:hidden;padding:26px 0;background:var(--hx-alt);border-top:1px solid var(--hx-line);border-bottom:1px solid var(--hx-line)}
    .hx-track{display:flex;gap:18px;width:max-content;animation:hxScroll 32s linear infinite}
    .hx-marq:hover .hx-track{animation-play-state:paused}
    @keyframes hxScroll{to{transform:translateX(-50%)}}
    .hx-chip{display:flex;align-items:center;gap:10px;padding:12px 24px;border-radius:50px;background:var(--hx-card);border:1px solid var(--hx-line);font-weight:600;font-size:14px;color:var(--hx-text);white-space:nowrap;font-family:'Poppins',sans-serif}
    .hx-chip i{color:var(--hx-p);font-size:18px}

    /* featured products */
    .hx-feat-row{display:flex;gap:18px;overflow-x:auto;padding:10px 4px 22px;scroll-snap-type:x mandatory;position:relative;z-index:1}
    .hx-prod{min-width:230px;max-width:230px;scroll-snap-align:start;cursor:pointer;padding:0}
    .hx-prod .im{height:170px;background:#fff;display:flex;align-items:center;justify-content:center;border-bottom:1px solid var(--hx-line)}
    .hx-prod .im img{max-width:90%;max-height:90%;object-fit:contain;transition:transform .4s}
    .hx-prod:hover .im img{transform:scale(1.08)}
    .hx-prod .bd{padding:14px 16px 18px}
    .hx-prod h4{margin:0 0 6px;font-size:15px;color:var(--hx-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .hx-prod .pr{font-weight:700;color:var(--hx-ph);font-size:16px}
    body.dark-mode .hx-prod .pr{color:var(--hx-p)}

    /* CTA banner */
    .hx-banner{margin:0;padding:64px 6%;text-align:center;color:#fff;background:linear-gradient(120deg,var(--hx-ph),var(--hx-p) 55%,var(--hx-a));position:relative;overflow:hidden;font-family:'Poppins',sans-serif}
    .hx-banner h2{margin:0 0 10px;font-size:clamp(24px,3.4vw,36px)}
    .hx-banner p{margin:0 auto 26px;max-width:620px;opacity:.92;line-height:1.6}
    .hx-banner .c{position:absolute;border-radius:50%;background:rgba(255,255,255,.1);animation:hxFloat 10s ease-in-out infinite}

    @media(max-width:980px){.hx-stats{grid-template-columns:repeat(2,1fr)}.hx-services{grid-template-columns:repeat(2,1fr)}.hx-show{grid-template-columns:1fr}.hx-steps{grid-template-columns:repeat(2,1fr);row-gap:30px}.hx-step:after{display:none}}
    @media(max-width:600px){.hx-sec{padding:50px 5%}.hx-services{grid-template-columns:1fr}.hx-stat b{font-size:28px}}
    @media(prefers-reduced-motion:reduce){.hx-reveal{opacity:1;transform:none;transition:none}.hx-blob,.hx-bar,.hx-line,.hx-float,.hx-track,.hx-banner .c{animation:none}.hx-line{stroke-dashoffset:0}}

    /* falling leaves removed */
    .leaf-container,.leaf{display:none!important}

    /* ---- NEW HERO: clean layout + clickable orbit objects ---- */
    #homePage.hx-newhero>.hero{display:none}
    .hx-hero{position:relative;min-height:calc(100vh - 76px);display:flex;align-items:center;padding:36px 6% 80px;overflow:hidden;background:var(--hx-bg);color:var(--hx-text);font-family:'Poppins',sans-serif;box-sizing:border-box}
    .hx-bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
    .hx-bg .blob{position:absolute;border-radius:50%;filter:blur(90px);animation:hxDrift 16s ease-in-out infinite}
    .hx-bg .b1{width:520px;height:520px;background:var(--hx-p);left:-140px;top:-140px;opacity:.32}
    .hx-bg .b2{width:480px;height:480px;background:var(--hx-a);right:-120px;bottom:-160px;opacity:.3;animation-delay:-6s}
    .hx-bg .b3{width:300px;height:300px;background:#00f2fe;right:34%;top:8%;opacity:.16;animation-delay:-10s}
    @keyframes hxDrift{50%{transform:translate(50px,40px) scale(1.15)}}
    .hx-bg .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(127,127,127,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(127,127,127,.13) 1px,transparent 1px);background-size:48px 48px;-webkit-mask-image:radial-gradient(ellipse at 60% 50%,#000 15%,transparent 72%);mask-image:radial-gradient(ellipse at 60% 50%,#000 15%,transparent 72%)}
    .hx-bg .glyph{position:absolute;font-family:monospace;font-weight:700;color:var(--hx-p);opacity:.25;animation:hxBob 6s ease-in-out infinite}
    @keyframes hxBob{50%{transform:translateY(-12px)}}
    .hx-hero-in{position:relative;z-index:2;width:100%;max-width:1320px;margin:0 auto;display:grid;grid-template-columns:1.02fr 1fr;gap:24px;align-items:center}
    .hx-pill{display:inline-flex;align-items:center;gap:8px;padding:7px 16px;border-radius:50px;background:rgba(127,127,127,.12);border:1px solid var(--hx-line);font-size:12.5px;font-weight:600;color:var(--hx-ph);letter-spacing:.4px}
    body.dark-mode .hx-pill{color:var(--hx-p)}
    .hx-hero h1{font-size:clamp(34px,5.1vw,64px);line-height:1.08;margin:18px 0 16px;font-weight:800;letter-spacing:-1px;color:var(--hx-text);text-shadow:none}
    .hx-hero h1 .g{display:block;background:linear-gradient(90deg,var(--hx-p),var(--hx-a),#00b4d8,var(--hx-p));background-size:300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:hxGrad 6s linear infinite}
    .hx-hero p.lead{font-size:16.5px;line-height:1.7;color:var(--hx-muted);max-width:520px;margin:0}
    .hx-hero .hx-cta-row{justify-content:flex-start;margin-top:28px}
    .hx-hint{margin-top:24px;font-size:13px;color:var(--hx-muted);display:flex;align-items:center;gap:8px}
    .hx-hint i{color:var(--hx-p);animation:hxBob 1.6s ease-in-out infinite}
    .hx-orbit{--s:min(600px,88vw);--n:clamp(46px,calc(var(--s)*.125),72px);position:relative;width:var(--s);height:var(--s);margin:0 auto;transition:transform .25s ease-out;will-change:transform}
    .hx-ring{position:absolute;left:50%;top:50%;border-radius:50%;transform:translate(-50%,-50%);animation:hxSpin linear infinite}
    .hx-ring.o{width:calc(var(--s)*.9);height:calc(var(--s)*.9);border:1.5px dashed rgba(127,127,127,.5);animation-duration:80s;--rr:.45}
    .hx-ring.i{width:calc(var(--s)*.56);height:calc(var(--s)*.56);border:1.5px solid rgba(127,127,127,.3);animation-duration:55s;animation-direction:reverse;--rr:.28}
    @keyframes hxSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}
    @keyframes hxSpinRev{to{transform:rotate(-360deg)}}
    .hx-orbit:hover .hx-ring,.hx-orbit:hover .nc{animation-play-state:paused}
    .hx-node{position:absolute;left:50%;top:50%;width:0;height:0;border:none;background:none;padding:0;cursor:pointer;font-family:inherit;transform:rotate(var(--a)) translateX(calc(var(--s)*var(--rr))) rotate(calc(var(--a)*-1))}
    .hx-node:hover,.hx-node:focus-within{z-index:30}
    .nc{position:absolute;left:calc(var(--n)/-2);top:calc(var(--n)/-2);width:var(--n);height:var(--n);animation:hxSpinRev linear infinite}
    .hx-ring.o .nc{animation-duration:80s}
    .hx-ring.i .nc{animation-duration:55s;animation-direction:reverse}
    .nb{position:absolute;inset:0;border-radius:28%;background:linear-gradient(135deg,var(--c1),var(--c2));display:flex;align-items:center;justify-content:center;font-size:calc(var(--n)*.42);color:#fff;box-shadow:0 14px 30px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.4);transition:transform .25s}
    .hx-node:hover .nb,.hx-node:focus-visible .nb{transform:scale(1.2) rotate(-4deg)}
    .lab{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11.5px;font-weight:700;color:var(--hx-text);background:var(--hx-card);padding:3px 11px;border-radius:20px;box-shadow:0 4px 12px rgba(0,0,0,.18);border:1px solid var(--hx-line)}
    .cnt{position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;border-radius:11px;background:#e34f26;color:#fff;font-size:11px;font-weight:700;font-style:normal;display:none;align-items:center;justify-content:center;padding:0 5px;box-shadow:0 2px 8px rgba(0,0,0,.35);z-index:2}
    .hx-core{position:absolute;left:50%;top:50%;width:calc(var(--s)*.25);height:calc(var(--s)*.25);transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 30% 28%,rgba(255,255,255,.55),transparent 42%),linear-gradient(135deg,var(--hx-p),var(--hx-a));box-shadow:0 0 70px var(--hx-p),inset -14px -14px 34px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:calc(var(--s)*.1);z-index:1}
    .hx-core i{animation:hxBob 4s ease-in-out infinite}
    .hx-core:before,.hx-core:after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--hx-p);opacity:0;animation:hxPulse 3.2s ease-out infinite}
    .hx-core:after{animation-delay:1.6s}
    @keyframes hxPulse{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.1);opacity:0}}
    .hx-pop{position:absolute;left:50%;top:calc(100% + 40px);transform:translateX(-50%) translateY(8px);width:250px;background:var(--hx-card);border:1px solid var(--hx-line);border-radius:14px;box-shadow:0 20px 44px rgba(0,0,0,.34);padding:12px;opacity:0;visibility:hidden;transition:opacity .2s,transform .2s;text-align:left;cursor:default;color:var(--hx-text)}
    .hx-pop:before{content:"";position:absolute;left:0;right:0;top:-44px;height:44px}
    .hx-node:hover .hx-pop,.hx-node:focus-within .hx-pop{opacity:1;visibility:visible;transform:translateX(-50%)}
    .hx-pop h5{margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:var(--hx-muted);font-weight:700}
    .hx-pop a{display:flex;align-items:center;gap:10px;padding:6px;border-radius:8px;color:var(--hx-text);font-size:13px;cursor:pointer;font-weight:500}
    .hx-pop a:hover{background:rgba(127,127,127,.15)}
    .hx-pop a img{width:34px;height:34px;object-fit:contain;background:#fff;border-radius:6px;border:1px solid var(--hx-line);flex-shrink:0}
    .hx-pop a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .hx-pop .more{display:block;text-align:center;font-weight:700;color:var(--hx-p);padding:8px 0 2px;font-size:12.5px}
    @media(max-width:980px){.hx-hero-in{grid-template-columns:1fr;text-align:center}.hx-hero p.lead{margin:0 auto}.hx-hero .hx-cta-row{justify-content:center}.hx-hint{justify-content:center}.hx-hero{padding-top:28px}}
    .hx-hero,.hx-sec,.core-offerings-section,.hx-banner{scroll-margin-top:76px}
    .hx-hero .hx-scrollhint{bottom:64px}
    @media(max-width:600px){.hx-orbit{--s:84vw}.lab{display:none}.hx-hero{padding-bottom:90px}.hx-hero h1{font-size:34px}.hx-bg .glyph{display:none}}
    @media(hover:none){.hx-pop{display:none}}
    @media(prefers-reduced-motion:reduce){.hx-ring,.nc,.hx-bg .blob,.hx-bg .glyph,.hx-core:before,.hx-core:after,.hx-core i,.hx-hint i,.hx-hero h1 .g{animation:none}}

    /* ---- Modern touches: glass header, rich footer, breadcrumbs, ripple, focus ---- */
    header{transition:padding .3s,background .3s,box-shadow .3s}
    header .logo-icon{transition:height .3s}
    header.hx-scrolled{background:rgba(255,255,255,.78)!important;-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px);box-shadow:0 6px 24px rgba(0,0,0,.1)!important;padding-top:5px!important;padding-bottom:5px!important}
    header.hx-scrolled .logo-icon{height:40px!important}
    body.dark-mode header.hx-scrolled{background:rgba(17,30,24,.78)!important}
    footer .hx-foot{display:grid;grid-template-columns:1.5fr 1fr 1fr 1.3fr;gap:30px;max-width:1200px;margin:0 auto 22px;padding:14px 4% 26px;text-align:left;border-bottom:1px solid rgba(255,255,255,.14)}
    footer .hx-foot h4{font-size:14px;letter-spacing:1px;text-transform:uppercase;color:#a3f3c4;margin:0 0 12px;font-weight:700}
    footer .hx-foot p{font-size:13px;line-height:1.7;opacity:.8;max-width:300px}
    footer .hx-foot a{display:block;color:rgba(255,255,255,.78);font-size:13px;padding:4px 0;cursor:pointer;text-decoration:none;transition:color .2s,padding .2s}
    footer .hx-foot a:hover{color:#a3f3c4;padding-left:6px}
    footer .hx-foot a i{width:20px;color:#a3f3c4}
    @media(max-width:900px){footer .hx-foot{grid-template-columns:1fr 1fr}}
    @media(max-width:560px){footer .hx-foot{grid-template-columns:1fr}}
    .hx-crumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--text-muted,#666);margin:0 0 14px}
    .hx-crumb a{color:var(--primary-color,#1b8a4f);cursor:pointer;font-weight:600}
    .hx-crumb a:hover{text-decoration:underline}
    .hx-crumb>i{font-size:9px;opacity:.6}
    .hx-btn,.shop-btn{position:relative;overflow:hidden}
    .hx-ripple{position:absolute;border-radius:50%;background:rgba(255,255,255,.5);transform:scale(0);animation:hxRip .65s ease-out;pointer-events:none}
    @keyframes hxRip{to{transform:scale(2.6);opacity:0}}
    a:focus-visible,button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid var(--primary-color,#1b8a4f);outline-offset:2px}

    /* ---- Sea: translucent animated water behind Core Offerings ---- */
    .hx-sea{background:linear-gradient(180deg,#16a6bb 0%,#0f6c88 14%,#0a4a66 50%,#052a3d 100%)}
    .hx-sea .water-waves-container{display:none}
    .hx-sea-cv{position:absolute;left:0;top:-80px;width:100%;z-index:2;pointer-events:none}

    /* ---- Core Offerings carousel (improved) ---- */
    .hx-co h2{background:linear-gradient(90deg,#ffffff,#a3f3c4,#00f2fe,#ffffff);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:hxGrad 7s linear infinite}
    .hx-co h2:after{content:"";display:block;width:70px;height:4px;border-radius:4px;background:linear-gradient(90deg,#00f2fe,#a3f3c4);margin:12px auto 0}
    .hx-co .carousel-scene{z-index:10}
    .hx-co-rings{position:absolute;left:50%;top:72%;width:680px;height:680px;max-width:96vw;max-height:96vw;transform:translate(-50%,-50%) rotateX(74deg);pointer-events:none;z-index:0}
    .hx-co-rings i{position:absolute;inset:0;border:2px dashed rgba(0,242,254,.4);border-radius:50%;animation:hxRingSpin 40s linear infinite}
    .hx-co-rings i+i{inset:70px;border-style:solid;border-color:rgba(255,255,255,.2);animation-duration:26s;animation-direction:reverse}
    @keyframes hxRingSpin{to{transform:rotate(360deg)}}
    .hx-co .slide-card{transition:filter .6s,box-shadow .6s;filter:brightness(.74) saturate(.85);-webkit-backface-visibility:hidden;backface-visibility:hidden}
    .hx-co .slide-card.is-front{filter:none;box-shadow:0 0 0 3px rgba(0,242,254,.7),0 0 46px rgba(0,242,254,.55),0 18px 40px rgba(0,0,0,.4)}
    .hx-co .slide-card i{width:74px;height:74px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#fff;box-shadow:0 8px 22px rgba(0,0,0,.18);font-size:2.1rem;margin-bottom:14px}
    .hx-co .slide-card:after{content:"\\2192";position:absolute;right:14px;bottom:12px;width:30px;height:30px;border-radius:50%;background:var(--primary-color,#1b8a4f);color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px}
    .hx-co-arrow{position:absolute;top:calc(50% - 23px);width:46px;height:46px;border-radius:50%;border:none;background:rgba(255,255,255,.16);color:#fff;font-size:18px;cursor:pointer;z-index:12;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background .2s,transform .2s}
    .hx-co-arrow:hover{background:rgba(255,255,255,.34);transform:scale(1.12)}
    .hx-co-arrow.l{left:5%}.hx-co-arrow.r{right:5%}
    .hx-co-info{position:relative;z-index:10;text-align:center;color:#fff;margin-top:58px;padding:0 6%;font-family:'Poppins',sans-serif}
    .hx-co-dots{display:flex;gap:10px;justify-content:center}
    .hx-co-dots b{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.35);cursor:pointer;transition:all .3s}
    .hx-co-dots b.on{width:30px;border-radius:6px;background:#00f2fe;box-shadow:0 0 12px #00f2fe}
    .hx-co-info h3{font-size:1.45rem;margin:14px 0 4px;color:#fff;font-weight:700}
    .hx-co-info p{font-size:.95rem;color:rgba(255,255,255,.85);margin:0 0 14px}
    @media(max-width:600px){.hx-co-arrow{width:38px;height:38px;font-size:15px}.hx-co-arrow.l{left:2%}.hx-co-arrow.r{right:2%}}
    @media(prefers-reduced-motion:reduce){.hx-co-rings i,.hx-co h2{animation:none}}

    /* ---- animation chrome: progress bar, section dots, scrollers ---- */
    .hx-progress{position:fixed;top:0;left:0;height:4px;width:0;background:linear-gradient(90deg,var(--hx-p),var(--hx-a),#00f2fe);z-index:10001;box-shadow:0 0 10px var(--hx-p);transition:width .12s linear}
    .hx-dots{position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:900;display:flex;flex-direction:column;gap:13px}
    .hx-dots a{position:relative;width:12px;height:12px;border-radius:50%;background:rgba(127,127,127,.5);display:block;cursor:pointer;transition:transform .3s,background .3s}
    .hx-dots a.on{background:var(--hx-p);transform:scale(1.5);box-shadow:0 0 10px var(--hx-p)}
    .hx-dots a span{position:absolute;right:22px;top:50%;transform:translateY(-50%);background:#1b1b1b;color:#fff;font-size:11px;padding:3px 10px;border-radius:6px;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .2s}
    .hx-dots a:hover span{opacity:1}
    .hx-scrollhint{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);width:34px;height:34px;border-radius:50%;border:2px solid var(--primary-color,#1b8a4f);color:var(--primary-color,#1b8a4f);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:3;animation:hxHint 1.6s ease-in-out infinite}
    @keyframes hxHint{50%{transform:translate(-50%,8px)}}
    .hx-scroller{position:relative;z-index:1}
    .hx-lane{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:12px 4px 26px;scrollbar-width:none;cursor:grab}
    .hx-lane::-webkit-scrollbar{display:none}
    .hx-lane.drag{cursor:grabbing;scroll-snap-type:none}
    .hx-arrow{position:absolute;top:calc(50% - 22px);width:44px;height:44px;border-radius:50%;border:none;background:var(--hx-card);color:var(--hx-p);box-shadow:0 6px 18px rgba(0,0,0,.28);cursor:pointer;z-index:3;font-size:16px;transition:transform .2s}
    .hx-arrow:hover{transform:scale(1.12)}.hx-arrow.l{left:-10px}.hx-arrow.r{right:-10px}
    .hx-job{min-width:270px;max-width:270px;scroll-snap-align:start;cursor:pointer;padding:22px}
    .hx-job p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
    .hx-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
    .hx-chips span{background:rgba(127,127,127,.14);border-radius:20px;padding:3px 10px;font-size:11.5px;color:var(--hx-muted)}
    @media(max-width:900px){.hx-dots{display:none}.hx-arrow{display:none}}
    @media(prefers-reduced-motion:reduce){.hx-title,.hx-scrollhint{animation:none}}

    /* ---- inner pages polish ---- */
    .tab-panel>h3{position:relative;padding-bottom:12px}
    .tab-panel>h3:after{content:"";position:absolute;left:0;bottom:0;width:60px;height:4px;border-radius:4px;background:linear-gradient(90deg,var(--primary-color),var(--accent-color))}
    .service-list-ul{list-style:none;margin:20px 0 0!important;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
    .service-list-ul li{background:var(--card-bg);border:1px solid var(--border-color);border-top:4px solid var(--primary-color);border-radius:14px;padding:18px;margin:0!important;box-shadow:0 4px 14px rgba(0,0,0,.05);transition:transform .3s,box-shadow .3s;line-height:1.6}
    .service-list-ul li:hover{transform:translateY(-6px);box-shadow:0 16px 30px rgba(0,0,0,.12)}
    .service-list-ul li strong{color:var(--primary-hover);display:block;margin-bottom:4px}
    body.dark-mode .service-list-ul li strong{color:var(--primary-color)}
    .hx-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px;margin-top:22px}
    .hx-pcard{display:flex;gap:14px;align-items:center;padding:18px;border-radius:14px;background:var(--card-bg);border:1px solid var(--border-color);text-decoration:none;color:var(--text-main);transition:transform .3s,box-shadow .3s;box-shadow:0 4px 14px rgba(0,0,0,.05)}
    .hx-pcard:hover{transform:translateY(-5px);box-shadow:0 14px 28px rgba(0,0,0,.12)}
    .hx-pcard .ic{width:50px;height:50px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;background:linear-gradient(135deg,var(--primary-color),var(--accent-color))}
    .hx-pcard b{display:block;font-size:15px}.hx-pcard small{color:var(--text-muted);font-size:12.5px}
    .hx-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px;max-width:820px}
    .hx-form .full{grid-column:1/-1}
    .hx-form input,.hx-form select,.hx-form textarea{width:100%;padding:11px;border:1px solid #ccc;border-radius:8px;font-family:'Poppins',sans-serif;font-size:13.5px;background:var(--card-bg);color:var(--text-main);box-sizing:border-box}
    .hx-form button{background:linear-gradient(135deg,var(--primary-color),var(--accent-color));color:#fff;border:none;padding:12px;border-radius:8px;font-weight:600;font-size:14.5px;cursor:pointer}
    .hx-form button:disabled{opacity:.6;cursor:wait}
    .hx-msg{font-size:13.5px;font-weight:600;margin-top:10px}.hx-msg.ok{color:#1b8a4f}.hx-msg.bad{color:#e34f26}
    @media(max-width:600px){.hx-form{grid-template-columns:1fr}}
    `;
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    Array.prototype.forEach.call(document.querySelectorAll('.leaf-container'), function (n) { if (n.parentNode) n.parentNode.removeChild(n); });

    var services = [
        ['fa-brands fa-salesforce', 'Salesforce CRM', 'Implementation, customization, automation, user support and process improvement.', 'serv-crm'],
        ['fa-solid fa-chart-line', 'SAP Business One', 'Implementation support, configuration, optimization, reporting and technical-functional help.', 'serv-erp'],
        ['fa-solid fa-code', 'Web Services', 'Development, maintenance, security and performance improvement with ongoing support.', 'serv-web'],
        ['fa-solid fa-microchip', 'Business Process Automation', 'Reduce manual work and improve operational efficiency with smart workflows.', 'serv-crm'],
        ['fa-solid fa-seedling', 'Environmental Services', 'Green tech consulting, paperless infrastructure and sustainability initiatives.', 'serv-env'],
        ['fa-solid fa-headset', 'Digital & Technical Support', 'Practical technology help tailored to your business requirements.', 'support']
    ];
    var steps = [
        ['fa-magnifying-glass', 'Understand', 'We study your business process first, before suggesting any technology.'],
        ['fa-pen-ruler', 'Plan', 'We recommend the right, practical solution with full transparency.'],
        ['fa-gears', 'Build', 'Implementation, configuration and automation done step by step.'],
        ['fa-life-ring', 'Support', 'Responsive support and improvements for long-term value.']
    ];
    var chips = [
        ['fa-brands fa-salesforce', 'Salesforce'], ['fa-solid fa-network-wired', 'SAP Business One'],
        ['fa-brands fa-aws', 'AWS'], ['fa-solid fa-bolt', 'Lightning Web Components'],
        ['fa-solid fa-seedling', 'Green Tech'], ['fa-solid fa-laptop-code', 'Web Development'],
        ['fa-solid fa-cloud', 'Cloud Solutions'], ['fa-solid fa-gears', 'Process Automation']
    ];

    function chipHtml() { return chips.map(function (c) { return '<div class="hx-chip"><i class="' + c[0] + '"></i>' + c[1] + '</div>'; }).join(''); }

    var servicesHtml = '<section class="hx-sec"><div class="hx-blob" style="width:320px;height:320px;left:-80px;top:40px"></div>' +
        '<h2 class="hx-title hx-reveal">What We Do</h2><p class="hx-sub hx-reveal">Technology solutions that solve business problems instead of creating unnecessary complexity.</p>' +
        '<div class="hx-grid hx-services">' + services.map(function (s, i) {
            return '<div class="hx-card hx-reveal" style="transition-delay:' + (i * 80) + 'ms"><div class="hx-ico"><i class="' + s[0] + '"></i></div><h3>' + s[1] + '</h3><p>' + s[2] +
                '</p><a class="hx-link" onclick="selectTab(\'' + s[3] + '\')">Learn more <i class="fa-solid fa-arrow-right"></i></a></div>';
        }).join('') + '</div></section>';

    var dashSvg = '<svg viewBox="0 0 400 240" role="img" aria-label="Business dashboard illustration">' +
        '<rect x="0" y="0" width="400" height="240" rx="12" fill="rgba(127,127,127,.06)"/>' +
        '<g stroke="rgba(127,127,127,.25)" stroke-width="1"><line x1="30" y1="190" x2="380" y2="190"/><line x1="30" y1="140" x2="380" y2="140"/><line x1="30" y1="90" x2="380" y2="90"/></g>' +
        [0, 1, 2, 3, 4, 5, 6].map(function (i) {
            var h = [60, 95, 75, 120, 100, 140, 115][i];
            return '<rect class="hx-bar" style="animation-delay:' + (i * .25) + 's" x="' + (46 + i * 48) + '" y="' + (190 - h) + '" width="26" height="' + h + '" rx="6" fill="var(--hx-p)" opacity=".85"/>';
        }).join('') +
        '<path class="hx-line" d="M50 150 C100 120 130 160 180 110 S270 90 330 50 S370 40 380 30" fill="none" stroke="var(--hx-a)" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="380" cy="30" r="6" fill="var(--hx-a)"/></svg>';

    var showHtml = '<section class="hx-sec alt"><div class="hx-blob" style="width:300px;height:300px;right:-60px;bottom:-40px"></div><div class="hx-show">' +
        '<div class="hx-reveal l"><h2>Smart Automation, Real Results</h2><p>We turn manual, repetitive work into reliable digital workflows across CRM, ERP and web platforms.</p>' +
        '<ul class="hx-checks"><li>Less manual work, faster operations</li><li>Clear reporting and transparent processes</li><li>Practical implementation with responsive support</li></ul>' +
        '<button class="hx-btn pri" onclick="selectTab(\'enquire\')"><i class="fa-solid fa-paper-plane"></i> Start Your Project</button></div>' +
        '<div class="hx-dash hx-reveal r">' + dashSvg +
        '<div class="hx-float f1"><i class="fa-solid fa-circle-check"></i> Workflow automated</div>' +
        '<div class="hx-float f2"><i class="fa-solid fa-chart-line"></i> Efficiency improving</div></div></div></section>';

    var processHtml = '<section class="hx-sec"><h2 class="hx-title hx-reveal">How We Work</h2><p class="hx-sub hx-reveal">A simple, transparent approach from first conversation to long-term support.</p>' +
        '<div class="hx-grid hx-steps">' + steps.map(function (s, i) {
            return '<div class="hx-step hx-reveal z" style="transition-delay:' + (i * 120) + 'ms"><div class="n"><i class="fa-solid ' + s[0] + '"></i></div><h4><span>' + (i + 1) + '.</span> ' + s[1] + '</h4><p>' + s[2] + '</p></div>';
        }).join('') + '</div></section>';

    var marqHtml = '<div class="hx-marq"><div class="hx-track">' + chipHtml() + chipHtml() + '</div></div>';

    var bannerHtml = '<section class="hx-banner" data-hx-label="Contact Us"><span class="c" style="width:220px;height:220px;left:-60px;top:-60px"></span><span class="c" style="width:160px;height:160px;right:8%;bottom:-50px;animation-delay:2s"></span>' +
        '<h2>Ready to Automate Your Business?</h2><p>Tell us what you need - from CRM and ERP to websites and green initiatives - and we will suggest the right solution.</p>' +
        '<div class="hx-cta-row" style="margin-top:0"><button class="hx-btn ghost" onclick="selectTab(\'enquire\')"><i class="fa-solid fa-clipboard-list"></i> Send Enquiry</button>' +
        '<a class="hx-btn ghost" href="https://wa.me/919716938334?text=Hello%20Dhami%20Group,%20I%20want%20to%20know%20more." target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp Us</a></div></section>';

    function init() {
        var home = document.getElementById('homePage');
        if (!home) return;

        // 1. Hero buttons
        var heroBox = home.querySelector('.hero-content-box');
        if (heroBox && !heroBox.querySelector('.hx-cta-row')) {
            var row = document.createElement('div');
            row.className = 'hx-cta-row';
            row.innerHTML = '<button class="hx-btn pri" onclick="selectTab(\'product\')"><i class="fa-solid fa-store"></i> Explore Products</button>' +
                '<button class="hx-btn ghost" onclick="selectTab(\'contact\')"><i class="fa-solid fa-phone"></i> Contact Us</button>';
            heroBox.appendChild(row);
        }

        // 2. Sections before / after the existing "Core Offerings" carousel
        var core = home.querySelector('.core-offerings-section');
        var top = document.createElement('div');
        top.innerHTML = servicesHtml + showHtml;
        var bottom = document.createElement('div');
        bottom.innerHTML = processHtml + marqHtml + bannerHtml;
        if (core) {
            core.parentNode.insertBefore(top, core);
            core.parentNode.insertBefore(bottom, core.nextSibling);
        } else {
            home.appendChild(top);
            home.appendChild(bottom);
        }

        annotate(top);
        annotate(bottom);
        var ctaRow = home.querySelector('.hx-cta-row');
        if (ctaRow) annotate(ctaRow);

        buildHero(home);
        var heroNew = home.querySelector('.hx-hero');
        if (heroNew && core) home.insertBefore(core, heroNew.nextSibling);   // Core Offerings now sits directly under the hero
        enhanceCore(core);
        seaEffect(core);

        // 3. Scroll reveal + counters
        function count(el) {
            var end = parseInt(el.getAttribute('data-count'), 10), suf = el.getAttribute('data-suffix') || '', t0 = null;
            function tick(t) {
                if (t0 === null) t0 = t;
                var p = Math.min((t - t0) / 1400, 1);
                el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? suf : '');
                if (p < 1) requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        }
        if ('IntersectionObserver' in window) {
            window.__hxObs = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (!e.isIntersecting) return;
                    e.target.classList.add('in');
                    e.target.querySelectorAll('[data-count]').forEach(count);
                    window.__hxObs.unobserve(e.target);
                });
            }, { threshold: 0.15 });
            home.querySelectorAll('.hx-reveal').forEach(function (el) { window.__hxObs.observe(el); });
        } else {
            home.querySelectorAll('.hx-reveal').forEach(function (el) { el.classList.add('in'); });
            home.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = el.getAttribute('data-count') + (el.getAttribute('data-suffix') || ''); });
        }

        initChrome(home);
        loadOrbitData();
        extras();
        modernUI();
    }

    // ---------- Salesforce hand-off (OFF for now - switch on later) ----------
    // Later: set  window.SF_CONFIG = { enabled: true, orgId: '00Dxxxxxxxxxxxx' }  (e.g. in index.html before this script).
    // Enquiry + contact forms are then ALSO posted to Salesforce Web-to-Lead. A Support form (Web-to-Case) and a Career
    // form can use the same pattern.
    window.SF_CONFIG = window.SF_CONFIG || { enabled: false, orgId: '', retUrl: '' };
    function sfSubmit(type, f) {
        var c = window.SF_CONFIG;
        if (!c || !c.enabled || !c.orgId) return;
        var frame = document.createElement('iframe');
        frame.name = 'sf_' + Date.now(); frame.style.display = 'none';
        var form = document.createElement('form');
        form.method = 'POST'; form.target = frame.name;
        form.action = 'https://webto.salesforce.com/servlet/servlet.WebToLead?encoding=UTF-8';
        var parts = String(f.name || '').trim().split(/\s+/);
        var data = { oid: c.orgId, retURL: c.retUrl || location.href, first_name: parts.length > 1 ? parts.slice(0, -1).join(' ') : '',
            last_name: parts[parts.length - 1] || '-', email: f.email || '', mobile: f.mobile || '', company: f.company || 'Individual',
            description: '[' + type + '] ' + (f.service ? f.service + ' - ' : '') + f.message, lead_source: 'Website' };
        Object.keys(data).forEach(function (k) { var i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = data[k]; form.appendChild(i); });
        document.body.appendChild(frame); document.body.appendChild(form);
        form.submit();
        setTimeout(function () { form.remove(); frame.remove(); }, 8000);
    }

    // ---------- Home page: click an object -> its content opens on its own page ----------
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.hxOpenProduct = function (id) { window.__pendingFocus = { type: 'product', id: String(id) }; if (typeof selectTab === 'function') selectTab('product'); };
    window.hxOpenJob = function (id) { window.__pendingFocus = { type: 'job', id: String(id) }; if (typeof selectTab === 'function') selectTab('career'); };

    // ---------- Hero: clean headline + clickable orbit objects ----------
    var ORBIT = [
        { r: 'o', a: 0,   ic: 'fa-brands fa-salesforce', c1: '#27b6ef', c2: '#0b5cab', t: 'Salesforce Services', tab: 'serv-crm' },
        { r: 'o', a: 90,  ic: 'fa-solid fa-chart-line',  c1: '#2aa9e6', c2: '#0b4f9c', t: 'SAP Business One',    tab: 'serv-erp' },
        { r: 'o', a: 180, ic: 'fa-solid fa-code',        c1: '#ff8a5c', c2: '#e34f26', t: 'Web Services',        tab: 'serv-web' },
        { r: 'o', a: 270, ic: 'fa-solid fa-seedling',    c1: '#3ddc97', c2: '#1b8a4f', t: 'Environmental Services', tab: 'serv-env' },
        { r: 'i', a: 30,  ic: 'fa-solid fa-box-open',    c1: '#fcd34d', c2: '#ea580c', t: 'Product',             tab: 'product', live: 'products' },
        { r: 'i', a: 150, ic: 'fa-solid fa-briefcase',   c1: '#b794f6', c2: '#6d28d9', t: 'Career',              tab: 'career',  live: 'jobs' },
        { r: 'i', a: 270, ic: 'fa-solid fa-headset',     c1: '#f78fc4', c2: '#be185d', t: 'Support',             tab: 'support' }
    ];
    function nodeHtml(n) {
        return '<button type="button" class="hx-node" style="--a:' + n.a + 'deg;--c1:' + n.c1 + ';--c2:' + n.c2 + '" data-tab="' + n.tab + '"' + (n.live ? ' data-live="' + n.live + '"' : '') + ' aria-label="' + n.t + '">' +
            '<span class="nc"><span class="nb"><i class="' + n.ic + '"></i></span><em class="cnt"></em><b class="lab">' + n.t + '</b>' + (n.live ? '<span class="hx-pop"></span>' : '') + '</span></button>';
    }
    function buildHero(home) {
        var old = home.querySelector('.hero');
        if (!old || home.querySelector('.hx-hero')) return;
        var s = document.createElement('section');
        s.className = 'hx-hero';
        s.innerHTML =
            '<div class="hx-bg"><i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i><span class="grid"></span>' +
            '<span class="glyph" style="left:2%;top:7%;font-size:34px">&lt;/&gt;</span><span class="glyph" style="left:44%;top:12%;font-size:26px;animation-delay:-2s">{ }</span>' +
            '<span class="glyph" style="left:48%;bottom:9%;font-size:30px;animation-delay:-4s">01</span></div>' +
            '<div class="hx-hero-in"><div class="hx-hero-copy">' +
            '<span class="hx-pill"><i class="fa-solid fa-leaf"></i> Dhami Digital Solution</span>' +
            '<h1><span>Smart Technology.</span> <span class="g">Sustainable Growth.</span></h1>' +
            '<p class="lead">Salesforce, SAP Business One, websites and business automation - built around your business process.</p>' +
            '<div class="hx-cta-row"><button class="hx-btn pri" onclick="selectTab(\'product\')"><i class="fa-solid fa-store"></i> Explore Products</button>' +
            '<button class="hx-btn ghost" onclick="selectTab(\'contact\')"><i class="fa-solid fa-phone"></i> Contact Us</button></div>' +
            '<div class="hx-hint"><i class="fa-solid fa-hand-pointer"></i> Click any object to explore</div></div>' +
            '<div class="hx-orbit"><div class="hx-ring o">' + ORBIT.filter(function (n) { return n.r === 'o'; }).map(nodeHtml).join('') + '</div>' +
            '<div class="hx-ring i">' + ORBIT.filter(function (n) { return n.r === 'i'; }).map(nodeHtml).join('') + '</div>' +
            '<div class="hx-core"><i class="fa-solid fa-earth-americas"></i></div></div></div>';
        home.insertBefore(s, old);
        home.classList.add('hx-newhero');
        Array.prototype.forEach.call(s.querySelectorAll('.hx-node'), function (node) {
            node.addEventListener('click', function () { if (typeof selectTab === 'function') selectTab(node.getAttribute('data-tab')); });
        });
        annotate(s);
        // gentle 3D follow-the-mouse on the orbit
        var orbit = s.querySelector('.hx-orbit');
        if (!reduced && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
            s.addEventListener('mousemove', function (ev) {
                if (ev.target.closest && ev.target.closest('.hx-node')) { orbit.style.transform = ''; return; }
                var r = s.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
                orbit.style.transform = 'perspective(1200px) rotateX(' + (-y * 9) + 'deg) rotateY(' + (x * 11) + 'deg)';
            });
            s.addEventListener('mouseleave', function () { orbit.style.transform = ''; });
        }
    }
    // Live counters + preview cards on the Product / Career objects
    function fillOrbit(kind, list) {
        var node = document.querySelector('.hx-node[data-live="' + kind + '"]');
        if (!node) return;
        var cnt = node.querySelector('.cnt');
        if (cnt) { cnt.textContent = list.length; cnt.style.display = list.length ? 'flex' : 'none'; }
        var pop = node.querySelector('.hx-pop');
        if (!pop || !list.length) return;
        var esc = typeof escapeHtml === 'function' ? escapeHtml : function (x) { return String(x); };
        var rows = list.slice(0, 3).map(function (it) {
            if (kind === 'products') {
                var imgs = typeof getProductImages === 'function' ? getProductImages(it) : (it.image_url ? [it.image_url] : []);
                var src = imgs.length ? (typeof formatImageUrl === 'function' ? formatImageUrl(imgs[0]) : imgs[0]) : '';
                return '<a onclick="event.stopPropagation();hxOpenProduct(\'' + esc(it.id) + '\')">' + (src ? '<img src="' + esc(src) + '" alt="" onerror="this.style.display=\'none\'">' : '<i class="fa-solid fa-box-open" style="width:34px;text-align:center;color:var(--hx-p)"></i>') + '<span>' + esc(it.name) + '</span></a>';
            }
            return '<a onclick="event.stopPropagation();hxOpenJob(\'' + esc(it.id) + '\')"><i class="fa-solid fa-briefcase" style="width:34px;text-align:center;color:var(--hx-p)"></i><span>' + esc(it.title) + '</span></a>';
        }).join('');
        pop.innerHTML = '<h5>' + (kind === 'products' ? 'Latest products' : 'Open positions') + '</h5>' + rows +
            '<span class="more" onclick="event.stopPropagation();selectTab(\'' + (kind === 'products' ? 'product' : 'career') + '\')">Open page <i class="fa-solid fa-arrow-right"></i></span>';
        annotate(pop);
    }

    // ---------- Sea: see-through animated water, a sailing boat, and waves that rise when the mouse moves ----------
    function seaEffect(core) {
        if (!core || core.__sea) return;
        var cv = document.createElement('canvas');
        var ctx = cv.getContext && cv.getContext('2d');
        if (!ctx) return;
        core.__sea = true;
        core.classList.add('hx-sea');
        cv.className = 'hx-sea-cv';
        core.insertBefore(cv, core.firstChild);

        var TOP = 80, Y0 = TOP + 10;                 // the canvas rises 80px above the section so the waves overlap the hero
        var W = 0, H = 0, N = 0, hgt, vel, tmpL, tmpR;
        var ripples = [], drops = [], bubbles = [];
        var onScreen = true, running = false, last = 0, tAcc = 0, lastImpulse = 0, frameMs = 0, slowAvg = 16, lite = false;
        var mouse = { x: 0, y: 0, ok: false };
        var boat = { x: 0, ang: 0, kick: 0 }, far = { x: 0 };
        var LAYERS = [
            { amp: 9,  len: 95,  sp: 0.9, ph: 0,   off: -5, hf: 0.35, light: [150, 235, 240, 0.30], dark: [40, 150, 150, 0.26] },
            { amp: 12, len: 130, sp: 0.7, ph: 1.7, off: 0,  hf: 0.75, light: [60, 190, 215, 0.36],  dark: [20, 110, 120, 0.32] },
            { amp: 10, len: 80,  sp: 1.1, ph: 3.1, off: 8,  hf: 1.0,  light: [14, 110, 150, 0.52],  dark: [8, 70, 80, 0.50] }
        ];

        function newBubble(init) {
            return { x: Math.random() * (W || 800), y: init ? Y0 + 40 + Math.random() * Math.max(60, H - Y0 - 40) : H + 10,
                r: 1.5 + Math.random() * 3.5, sp: 0.2 + Math.random() * 0.5, ph: Math.random() * 6.28 };
        }
        function resize() {
            var r = core.getBoundingClientRect();
            var w = Math.max(320, Math.round(r.width)), h = Math.round(r.height) + TOP;
            if (w === W && h === H) return;
            W = w; H = h;
            var dpr = Math.min(window.devicePixelRatio || 1, 1.6);
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            cv.style.height = H + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            N = Math.ceil(W / 7) + 1;
            hgt = new Float32Array(N); vel = new Float32Array(N); tmpL = new Float32Array(N); tmpR = new Float32Array(N);
            if (!bubbles.length) for (var i = 0; i < 28; i++) bubbles.push(newBubble(true));
            if (!boat.x) boat.x = W * 0.28;
            if (!far.x) far.x = W * 0.78;
            if (!running) frame(0, true);            // one still picture (also used when the visitor prefers reduced motion)
        }

        // height of the water surface: gentle sine waves + the "touched" part that the mouse stirs up
        function hAt(x) {
            var f = x / W * (N - 1), i = Math.max(0, Math.min(N - 2, Math.floor(f))), u = f - i;
            return hgt[i] * (1 - u) + hgt[i + 1] * u;
        }
        function surf(x, L) {
            return Y0 + L.off + L.amp * Math.sin(x / L.len + tAcc * L.sp + L.ph) + L.amp * 0.45 * Math.sin(x / (L.len * 0.43) - tAcc * L.sp * 1.35) + hAt(x) * L.hf;
        }
        // spring model of the surface: a push travels sideways as a wave and slowly dies out
        function stepWater() {
            var i, p, T = 0.02, D = 0.018, S = 0.22;
            for (i = 0; i < N; i++) { vel[i] += -T * hgt[i] - D * vel[i]; hgt[i] += vel[i]; }
            for (p = 0; p < 3; p++) {
                for (i = 0; i < N; i++) { tmpL[i] = i > 0 ? S * (hgt[i] - hgt[i - 1]) : 0; tmpR[i] = i < N - 1 ? S * (hgt[i] - hgt[i + 1]) : 0; }
                for (i = 0; i < N; i++) {
                    if (i > 0) { vel[i - 1] += tmpL[i]; hgt[i - 1] += tmpL[i]; }
                    if (i < N - 1) { vel[i + 1] += tmpR[i]; hgt[i + 1] += tmpR[i]; }
                }
            }
            for (i = 0; i < N; i++) { if (hgt[i] > 46) hgt[i] = 46; else if (hgt[i] < -46) hgt[i] = -46; }
        }
        function impulse(x, s) {
            var c = Math.round(x / W * (N - 1)), j, k;
            for (j = -3; j <= 3; j++) { k = c + j; if (k >= 0 && k < N) vel[k] -= s * (1 - Math.abs(j) / 4); }   // negative = the water rises
        }

        function onMove(ev) {
            var r = core.getBoundingClientRect();
            var x = ev.clientX - r.left, y = ev.clientY - r.top + TOP, now = performance.now();
            var dist = mouse.ok ? Math.sqrt((x - mouse.x) * (x - mouse.x) + (y - mouse.y) * (y - mouse.y)) : 0;
            mouse.x = x; mouse.y = y; mouse.ok = true;
            if (dist < 2) return;
            if (now - lastImpulse > 35) {
                lastImpulse = now;
                var depth = Math.max(0.35, 1 - (y - Y0) / (H * 0.95));
                var s = Math.min(2.4, dist * 0.07) * depth;
                impulse(x, s);
                if (s > 1.3 && drops.length < 36) for (var d = 0; d < 2; d++) drops.push({ x: x + (Math.random() - 0.5) * 20, y: surf(x, LAYERS[2]), vx: (Math.random() - 0.5) * 2.2, vy: -(2.2 + Math.random() * 2.6) });
                if (Math.abs(x - boat.x) < 140) boat.kick = Math.min(1.6, boat.kick + s * 0.35);
            }
            if (now - (onMove.lr || 0) > 70) {
                onMove.lr = now;
                ripples.push({ x: x, y: y, r: 3, a: 0.6 });
                if (ripples.length > 28) ripples.shift();
            }
        }

        function drawBoat(x, y, ang, s, alpha) {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
            ctx.fillStyle = '#6b4423'; ctx.fillRect(-2, -80, 4, 78);                                   // mast
            var sg = ctx.createLinearGradient(0, -78, 40, -10); sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#cfeaf7');
            ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(5, -76); ctx.quadraticCurveTo(44, -42, 40, -10); ctx.lineTo(5, -10); ctx.closePath(); ctx.fill();   // main sail
            ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.beginPath(); ctx.moveTo(-5, -70); ctx.lineTo(-5, -10); ctx.quadraticCurveTo(-30, -13, -42, -8); ctx.closePath(); ctx.fill();   // front sail
            ctx.fillStyle = '#e34f26'; ctx.beginPath(); ctx.moveTo(2, -80); ctx.lineTo(20, -75); ctx.lineTo(2, -70); ctx.closePath(); ctx.fill();   // flag
            var hg = ctx.createLinearGradient(0, -8, 0, 22); hg.addColorStop(0, '#fdfdfd'); hg.addColorStop(1, '#b9c6d3');
            ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-50, -8); ctx.quadraticCurveTo(-44, 16, -20, 22); ctx.lineTo(32, 22); ctx.quadraticCurveTo(50, 14, 58, -10); ctx.closePath(); ctx.fill();   // hull
            ctx.fillStyle = '#1b8a4f'; ctx.beginPath(); ctx.moveTo(-48, -2); ctx.lineTo(57, -4); ctx.lineTo(55, 3); ctx.lineTo(-45, 6); ctx.closePath(); ctx.fill();   // stripe
            ctx.restore();
        }

        function layerPath(L) {
            ctx.beginPath(); ctx.moveTo(0, H);
            for (var x = 0; x <= W; x += 6) ctx.lineTo(x, surf(x, L));
            ctx.lineTo(W, H); ctx.closePath();
        }
        function fillLayer(L, dark) {
            var c = dark ? L.dark : L.light, g = ctx.createLinearGradient(0, Y0 - 30, 0, H);
            g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + c[3] + ')');
            g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (c[3] * 0.4) + ')');
            layerPath(L); ctx.fillStyle = g; ctx.fill();
        }
        function crest(L, color, width, glow) {
            ctx.beginPath();
            for (var x = 0; x <= W; x += 6) { if (x === 0) ctx.moveTo(x, surf(x, L)); else ctx.lineTo(x, surf(x, L)); }
            ctx.lineWidth = width; ctx.strokeStyle = color;
            ctx.stroke();
            if (glow) { ctx.lineWidth = width * 3.2; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.stroke(); }   // soft glow (cheaper than shadowBlur)
        }

        function frame(ts, once) {
            var t0 = performance.now(), dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016, i, k;
            last = ts; tAcc += dt;
            if (!once) { slowAvg = slowAvg * 0.95 + dt * 1000 * 0.05; if (tAcc > 3 && slowAvg > 45) lite = true; }
            var dark = document.body.classList.contains('dark-mode');
            if (!once) stepWater();
            ctx.clearRect(0, 0, W, H);

            fillLayer(LAYERS[0], dark);                                     // far water
            far.x -= 9 * dt; if (far.x < -80) far.x = W + 80;               // small boat far away
            drawBoat(far.x, surf(far.x, LAYERS[0]) - 6, (surf(far.x + 20, LAYERS[0]) - surf(far.x - 20, LAYERS[0])) / 40, 0.4, 0.55);

            ctx.globalCompositeOperation = 'lighter';                       // sunlight rays under the water
            for (i = 0; i < (lite ? 0 : 6); i++) {
                var bx = (i + 0.5) / 6 * W + Math.sin(tAcc * 0.25 + i * 1.7) * 60, wt = 26 + 10 * Math.sin(tAcc * 0.6 + i), sk = 140 + 40 * Math.sin(tAcc * 0.2 + i);
                var rg = ctx.createLinearGradient(0, Y0, 0, H);
                rg.addColorStop(0, 'rgba(190,255,255,' + (dark ? 0.07 : 0.16) + ')'); rg.addColorStop(1, 'rgba(190,255,255,0)');
                ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(bx - wt, Y0); ctx.lineTo(bx + wt, Y0); ctx.lineTo(bx + wt + sk + 60, H); ctx.lineTo(bx - wt + sk - 20, H); ctx.closePath(); ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';

            fillLayer(LAYERS[1], dark);                                     // middle water
            crest(LAYERS[1], 'rgba(255,255,255,0.35)', 1.2, false);

            boat.x += 26 * dt; if (boat.x > W + 120) boat.x = -120;         // the boat rides the middle wave
            var by = surf(boat.x, LAYERS[1]), yl = surf(boat.x - 34, LAYERS[1]), yr = surf(boat.x + 34, LAYERS[1]);
            var target = Math.atan2(yr - yl, 68) + Math.sin(tAcc * 3.2) * 0.05 * boat.kick;
            boat.ang += (target - boat.ang) * 0.1; boat.kick *= 0.985;
            drawBoat(boat.x, by - 10, boat.ang, 1, 1);   // hull dips into the water

            fillLayer(LAYERS[2], dark);                                     // front water hides the lower part of the boat
            crest(LAYERS[2], 'rgba(255,255,255,0.75)', 2, true);

            for (i = ripples.length - 1; i >= 0; i--) {                     // rings that spread from the mouse
                var rp = ripples[i];
                ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, 0, 6.2832);
                ctx.strokeStyle = 'rgba(255,255,255,' + rp.a + ')'; ctx.lineWidth = 1.6; ctx.stroke();
                rp.r += 1.9; rp.a *= 0.962;
                if (rp.a < 0.03) ripples.splice(i, 1);
            }
            for (i = drops.length - 1; i >= 0; i--) {                       // splash droplets
                var dp = drops[i];
                dp.vy += 0.18; dp.x += dp.vx; dp.y += dp.vy;
                if (dp.y > surf(dp.x, LAYERS[2]) + 2) { drops.splice(i, 1); continue; }
                ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(dp.x, dp.y, 2, 0, 6.2832); ctx.fill();
            }
            for (i = 0; i < bubbles.length; i++) {                          // bubbles rising
                var b = bubbles[i];
                b.y -= b.sp; b.x += Math.sin(tAcc * 1.3 + b.ph) * 0.25;
                if (b.y < Y0 + 8) { bubbles[i] = newBubble(false); continue; }
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.2832);
                ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
            }
            for (k = 0; k < 14; k++) {                                      // sun glints on the surface
                var gx = (k * 97 + 40) % W, ga = Math.max(0, Math.sin(tAcc * 2 + k * 1.7)) * 0.85;
                if (ga < 0.05) continue;
                ctx.fillStyle = 'rgba(255,255,255,' + ga + ')'; ctx.beginPath(); ctx.arc(gx, surf(gx, LAYERS[2]) - 2, 1.6, 0, 6.2832); ctx.fill();
            }
            frameMs = frameMs * 0.9 + (performance.now() - t0) * 0.1;
        }

        function loop(ts) { if (!running) return; frame(ts); requestAnimationFrame(loop); }
        function start() { if (running || reduced || !onScreen || document.hidden) return; running = true; last = 0; requestAnimationFrame(loop); }
        function stop() { running = false; }

        if (!reduced) core.addEventListener('pointermove', onMove);
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) start(); else stop(); }, { rootMargin: '120px' }).observe(core);
        document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
        window.addEventListener('resize', resize);
        if (window.ResizeObserver) new ResizeObserver(resize).observe(core);
        core.__seaDebug = function () { var m = 0, i; for (i = 0; i < N; i++) m = Math.max(m, Math.abs(hgt[i])); return { maxH: +m.toFixed(2), ripples: ripples.length, drops: drops.length, boatX: Math.round(boat.x), running: running, lite: lite, W: W, H: H, frameMs: +frameMs.toFixed(2) }; };
        resize();
        start();
    }

    // ---------- Core Offerings (3D carousel): arrows, dots, info panel, glow on the front card ----------
    function enhanceCore(core) {
        if (!core || core.__hx) return;
        var scene = core.querySelector('.carousel-scene'), spinner = core.querySelector('.carousel-spinner');
        var cards = spinner ? Array.prototype.slice.call(spinner.querySelectorAll('.slide-card')) : [];
        var n = cards.length;
        if (!scene || !spinner || !n) return;
        core.__hx = true;
        core.classList.add('hx-co');
        var step = 360 / n;

        var rings = document.createElement('div');
        rings.className = 'hx-co-rings';
        rings.innerHTML = '<i></i><i></i>';
        scene.insertBefore(rings, scene.firstChild);

        ['l', 'r'].forEach(function (side) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'hx-co-arrow ' + side;
            b.setAttribute('aria-label', side === 'l' ? 'Previous' : 'Next');
            b.innerHTML = '<i class="fa-solid fa-chevron-' + (side === 'l' ? 'left' : 'right') + '"></i>';
            b.onclick = function (ev) {
                ev.stopPropagation();
                if (typeof resetAutoRotate === 'function') resetAutoRotate();
                window.moveCarousel(side === 'l' ? 1 : -1);
            };
            scene.appendChild(b);
        });

        var info = document.createElement('div');
        info.className = 'hx-co-info';
        info.innerHTML = '<div class="hx-co-dots">' + cards.map(function () { return '<b></b>'; }).join('') + '</div>' +
            '<h3 class="t"></h3><p class="d"></p><button type="button" class="hx-btn ghost go"><span>Learn more</span> <i class="fa-solid fa-arrow-right"></i></button>';
        var hint = core.querySelector('.carousel-drag-hint');
        core.insertBefore(info, hint || null);
        annotate(info);

        var dots = info.querySelectorAll('.hx-co-dots b');
        var goBtn = info.querySelector('.go'), tEl = info.querySelector('.t'), dEl = info.querySelector('.d');
        var activeTab = null;

        function frontIndex() {
            var a = (typeof currentAngle === 'number') ? currentAngle : 0;
            return ((Math.round(-a / step) % n) + n) % n;
        }
        function update() {
            var k = frontIndex(), c = cards[k];
            cards.forEach(function (card, i) { card.classList.toggle('is-front', i === k); });
            Array.prototype.forEach.call(dots, function (d, i) { d.className = i === k ? 'on' : ''; });
            var h3 = c.querySelector('h3'), p = c.querySelector('p');
            if (h3 && tEl.innerHTML !== h3.innerHTML) tEl.innerHTML = h3.innerHTML;
            if (p && dEl.innerHTML !== p.innerHTML) dEl.innerHTML = p.innerHTML;
            var m = /'([^']+)'/.exec(c.getAttribute('onclick') || '');
            activeTab = m ? m[1] : null;
        }
        function goTo(k) {
            var diff = k - frontIndex();
            if (diff > n / 2) diff -= n;
            if (diff < -n / 2) diff += n;
            if (typeof currentAngle === 'number') currentAngle -= diff * step;
            spinner.style.transform = 'rotateY(' + currentAngle + 'deg)';
            if (typeof resetAutoRotate === 'function') resetAutoRotate();
            update();
        }
        Array.prototype.forEach.call(dots, function (d, i) { d.onclick = function () { goTo(i); }; });
        goBtn.onclick = function () { if (activeTab && typeof selectTab === 'function') selectTab(activeTab); };

        // keep the panel in step with every rotation (auto, arrows, drag) and with language changes
        var orig = window.moveCarousel;
        if (typeof orig === 'function') window.moveCarousel = function (d) { orig(d); update(); };
        setInterval(update, 1200);
        // stop auto-rotation while the mouse is on the carousel
        scene.addEventListener('mouseenter', function () { if (typeof autoRotate !== 'undefined') clearInterval(autoRotate); });
        scene.addEventListener('mouseleave', function () { if (typeof resetAutoRotate === 'function') resetAutoRotate(); });
        update();
    }

    // ---------- Multi scrollers: arrows, drag, auto-play ----------
    function makeScroller(wrap) {
        var lane = wrap.querySelector('.hx-lane');
        if (!lane || lane.__hx) return;
        lane.__hx = true;
        var paused = false;
        function step(dir) {
            var card = lane.firstElementChild, w = card ? card.getBoundingClientRect().width + 18 : 280;
            var max = lane.scrollWidth - lane.clientWidth;
            if (dir > 0 && lane.scrollLeft >= max - 4) lane.scrollTo({ left: 0, behavior: 'smooth' });
            else if (dir < 0 && lane.scrollLeft <= 4) lane.scrollTo({ left: max, behavior: 'smooth' });
            else lane.scrollBy({ left: dir * w, behavior: 'smooth' });
        }
        var l = wrap.querySelector('.hx-arrow.l'), r = wrap.querySelector('.hx-arrow.r');
        if (l) l.onclick = function () { step(-1); };
        if (r) r.onclick = function () { step(1); };
        var down = false, moved = false, sx = 0, sl = 0;
        lane.addEventListener('mousedown', function (ev) { down = true; moved = false; sx = ev.pageX; sl = lane.scrollLeft; lane.classList.add('drag'); });
        window.addEventListener('mouseup', function () { down = false; lane.classList.remove('drag'); });
        lane.addEventListener('mousemove', function (ev) { if (!down) return; var dx = ev.pageX - sx; if (Math.abs(dx) > 5) moved = true; lane.scrollLeft = sl - dx; });
        lane.addEventListener('click', function (ev) { if (moved) { ev.stopPropagation(); ev.preventDefault(); moved = false; } }, true);   // a drag must not count as a click
        wrap.addEventListener('mouseenter', function () { paused = true; });
        wrap.addEventListener('mouseleave', function () { paused = false; });
        wrap.addEventListener('touchstart', function () { paused = true; }, { passive: true });
        wrap.addEventListener('touchend', function () { setTimeout(function () { paused = false; }, 4000); });
        if (!reduced) setInterval(function () { if (!paused && !document.hidden && lane.offsetParent !== null) step(1); }, 3600);
    }

    // ---------- Section dots + scroll progress ----------
    function refreshDots() {
        var home = document.getElementById('homePage');
        if (!home) return;
        var wrap = document.getElementById('hxDots');
        if (!wrap) { wrap = document.createElement('div'); wrap.id = 'hxDots'; wrap.className = 'hx-dots'; document.body.appendChild(wrap); }
        var items = Array.prototype.slice.call(home.querySelectorAll('.hx-hero, .hero, .hx-sec, .core-offerings-section, .hx-banner'))
            .filter(function (el) { return el.style.display !== 'none' && !(el.classList.contains('hero') && home.classList.contains('hx-newhero')); });
        wrap.innerHTML = items.map(function (el, i) {
            var h2 = el.querySelector('h2');
            var lab = el.getAttribute('data-hx-label') || ((el.classList.contains('hero') || el.classList.contains('hx-hero')) ? 'Home' : (h2 ? h2.textContent.trim() : 'Section ' + (i + 1)));
            return '<a><span>' + lab + '</span></a>';
        }).join('');
        wrap.__items = items;
        Array.prototype.forEach.call(wrap.querySelectorAll('a'), function (a, i) {
            a.onclick = function () { items[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        });
        annotate(wrap);
        onScroll();
    }
    function onScroll() {
        // works whether the page scrolls on <html> or on <body>
        var de = document.documentElement, bd = document.body;
        var max = Math.max(de.scrollHeight - de.clientHeight, bd.scrollHeight - bd.clientHeight);
        var y = Math.max(window.pageYOffset || 0, de.scrollTop || 0, bd.scrollTop || 0);
        var bar = document.getElementById('hxProgress');
        if (bar) bar.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
        var hd = document.querySelector('header');
        if (hd) hd.classList.toggle('hx-scrolled', y > 30);
        var wrap = document.getElementById('hxDots'), home = document.getElementById('homePage');
        if (!wrap || !home) return;
        var visible = home.getClientRects().length > 0;
        wrap.style.display = visible ? '' : 'none';
        if (!visible || !wrap.__items) return;
        var cur = 0, line = window.innerHeight * 0.4;
        wrap.__items.forEach(function (el, i) { if (el.getBoundingClientRect().top <= line) cur = i; });
        var links = wrap.querySelectorAll('a');
        for (var i = 0; i < links.length; i++) links[i].className = i === cur ? 'on' : '';
    }

    function initChrome(home) {
        if (!document.getElementById('hxProgress')) {
            var pb = document.createElement('div'); pb.id = 'hxProgress'; pb.className = 'hx-progress'; document.body.appendChild(pb);
        }
        var hero = home.querySelector('.hx-hero') || home.querySelector('.hero');
        if (hero && !hero.querySelector('.hx-scrollhint')) {
            var hint = document.createElement('div'); hint.className = 'hx-scrollhint'; hint.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
            hint.onclick = function () { var t = home.querySelector('.core-offerings-section') || home.querySelector('.hx-sec'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
            hero.appendChild(hint);
        }
        Array.prototype.forEach.call(home.querySelectorAll('.hx-scroller'), makeScroller);
        refreshDots();
        var ticking = false;
        document.addEventListener('scroll', function () { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); }, true);   // capture: scroll events of <body> do not bubble
        window.addEventListener('resize', onScroll);

        // 3D tilt on cards (mouse devices only)
        if (!reduced && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
            document.addEventListener('mousemove', function (ev) {
                var c = ev.target.closest && ev.target.closest('.hx-card');
                if (!c) return;
                var r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
                c.style.transform = 'perspective(800px) rotateX(' + (-y * 8) + 'deg) rotateY(' + (x * 10) + 'deg) translateY(-6px)';
            });
            document.addEventListener('mouseout', function (ev) {
                var c = ev.target.closest && ev.target.closest('.hx-card');
                if (c && !c.contains(ev.relatedTarget)) c.style.transform = '';
            });
        }
    }

    // ---------- Product / Career objects: live counter + preview card (data from the same Supabase client as main.js) ----------
    function loadOrbitData() {
        try {
            if (typeof sb === 'undefined' || !sb) return;
            ['products', 'jobs'].forEach(function (kind) {
                sb.from(kind).select('*').order('created_at', { ascending: false }).limit(50).then(function (res) {
                    var active = (res.data || []).filter(function (x) { return x.status !== 'Inactive' && x.status !== 'Hidden'; });
                    fillOrbit(kind, active);
                    refreshDots();
                });
            });
        } catch (err) { console.warn('Orbit data unavailable:', err); }
    }

    // ---------- Modern touches ----------
    function richFooter() {
        var f = document.querySelector('footer');
        if (!f || f.querySelector('.hx-foot')) return;
        function lk(fn, label) { return '<a onclick="' + fn + '">' + label + '</a>'; }
        var d = document.createElement('div');
        d.className = 'hx-foot';
        d.innerHTML =
            '<div><h4>Dhami Group</h4><p>Salesforce, SAP Business One, websites and business automation - built around your business process.</p></div>' +
            '<div><h4>Quick Links</h4>' + lk('showHome()', 'Home') + lk("selectTab('about')", 'About Us') + lk("selectTab('product')", 'Product') +
                lk("selectTab('partners')", 'Our Partners') + lk("selectTab('career')", 'Career') + lk("selectTab('contact')", 'Contact') + '</div>' +
            '<div><h4>Our Services</h4>' + lk("selectTab('serv-crm')", 'CRM Services') + lk("selectTab('serv-erp')", 'ERP Services') + lk("selectTab('serv-web')", 'Web Services') +
                lk("selectTab('serv-env')", 'Environmental Services') + lk("selectTab('enquire')", 'Enquire') + lk("selectTab('support')", 'Support') + '</div>' +
            '<div><h4>Contact</h4><a href="tel:+919716938334"><i class="fa-solid fa-phone"></i>9716938334</a><a href="tel:+918586888178"><i class="fa-solid fa-phone"></i>8586888178</a>' +
                '<a href="mailto:pspujari88@gmail.com"><i class="fa-solid fa-envelope"></i>pspujari88@gmail.com</a><a><i class="fa-solid fa-location-dot"></i>Laxmi Nagar, Delhi</a></div>';
        f.insertBefore(d, f.firstChild);
        annotate(d);
    }

    // "Home > Page" line on top of every inner page (title follows the language)
    function breadcrumbs() {
        Array.prototype.forEach.call(document.querySelectorAll('.tab-panel'), function (panel) {
            if (panel.querySelector('.hx-crumb')) return;
            var h = panel.querySelector('h3');
            if (!h) return;
            var tEl = h.hasAttribute('data-i18n') ? h : h.querySelector('[data-i18n]');
            var key = tEl ? tEl.getAttribute('data-i18n') : '';
            var c = document.createElement('div');
            c.className = 'hx-crumb';
            c.innerHTML = '<a onclick="showHome()"><i class="fa-solid fa-house"></i> Home</a><i class="fa-solid fa-chevron-right"></i><span' + (key ? ' data-i18n="' + key + '"' : '') + '>' + (tEl ? tEl.innerHTML : h.textContent) + '</span>';
            var wrapper = panel.querySelector('.about-content-wrapper');
            (wrapper || panel).insertBefore(c, (wrapper || panel).firstChild);
            annotate(c);
        });
    }

    // remember dark mode, colour theme and language between visits
    function rememberPrefs() {
        function load() { try { return JSON.parse(localStorage.getItem('dg_prefs') || '{}'); } catch (err) { return {}; } }
        function save(patch) { try { var p = load(); Object.keys(patch).forEach(function (k) { p[k] = patch[k]; }); localStorage.setItem('dg_prefs', JSON.stringify(p)); } catch (err) { /* storage blocked */ } }
        function wrap(name, after) {
            var o = window[name];
            if (typeof o !== 'function') return;
            window[name] = function () { var r = o.apply(this, arguments); try { after.apply(this, arguments); } catch (err) { /* ignore */ } return r; };
        }
        var p = load();
        // restore first, then start listening (so restoring does not overwrite anything)
        if (p.dark && !document.body.classList.contains('dark-mode') && typeof window.toggleTheme === 'function') window.toggleTheme();
        if (p.custom && typeof window.applyCustomColor === 'function') window.applyCustomColor(p.custom);
        else if (p.preset && typeof window.selectPresetTheme === 'function') window.selectPresetTheme(p.preset);
        if (p.lang && p.lang !== 'en' && typeof window.changeLanguage === 'function' && typeof translations !== 'undefined' && translations[p.lang]) {
            var sel = Array.prototype.filter.call(document.querySelectorAll('select'), function (s) { return (s.getAttribute('onchange') || '').indexOf('changeLanguage') === 0; })[0];
            if (sel) sel.value = p.lang;
            window.changeLanguage(p.lang);
        }
        wrap('toggleTheme', function () { save({ dark: document.body.classList.contains('dark-mode') }); });
        wrap('selectPresetTheme', function (n) { save({ preset: n, custom: null }); });
        wrap('applyCustomColor', function (hex) { save({ custom: hex }); });
        wrap('changeLanguage', function (l) { save({ lang: l }); });
    }

    // soft ripple on buttons
    function rippleEffect() {
        if (reduced) return;
        document.addEventListener('click', function (ev) {
            var b = ev.target.closest && ev.target.closest('.hx-btn, .shop-btn');
            if (!b) return;
            var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement('span');
            s.className = 'hx-ripple';
            s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (ev.clientX - r.left - d / 2) + 'px;top:' + (ev.clientY - r.top - d / 2) + 'px';
            b.appendChild(s);
            setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 700);
        });
    }

    function modernUI() {
        richFooter();
        breadcrumbs();
        rippleEffect();
        // main.js resets theme + language to the defaults in its own DOMContentLoaded handler, which runs after this one -> restore afterwards
        setTimeout(rememberPrefs, 0);
    }

    // ---------- Extras: partners, support, WhatsApp, contact + enquiry forms ----------
    function sendEnquiry(type, f) {
        try { sfSubmit(type, f); } catch (err) { console.warn('Salesforce hand-off failed', err); }
        var tasks = [];
        // 1) save in the database (Admin > Messages)
        if (typeof sb !== 'undefined' && sb) {
            tasks.push(sb.from('enquiries').insert({
                type: type, name: f.name, email: f.email || '', mobile: f.mobile || '',
                company: f.company || '', service: f.service || '', message: f.message
            }).then(function (r) { if (r.error) console.warn('Enquiry save failed:', r.error.message); return !r.error; })
              .catch(function () { return false; }));
        }
        // 2) e-mail notification (same service your contact form used before)
        tasks.push(fetch('https://formsubmit.co/ajax/pspujari88@gmail.com', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ _subject: 'New ' + type + ' - Dhami Group', Name: f.name, Email: f.email, Mobile: f.mobile,
                Company: f.company || '-', Service: f.service || '-', Message: f.message })
        }).then(function (r) { return r.ok; }).catch(function () { return false; }));
        return Promise.all(tasks).then(function (res) { return res.some(Boolean); });
    }

    function wireForm(form, type, fields) {
        var btn = form.querySelector('button[type=submit]');
        var msg = document.createElement('div');
        msg.className = 'hx-msg full';
        form.appendChild(msg);
        var hp = document.createElement('input');          // honeypot against spam bots
        hp.type = 'text'; hp.name = '_hp'; hp.tabIndex = -1; hp.autocomplete = 'off';
        hp.style.cssText = 'position:absolute;left:-9999px;height:0;width:0;opacity:0';
        form.appendChild(hp);
        form.removeAttribute('action'); form.removeAttribute('method');
        form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            if (hp.value) return;
            var f = {};
            Object.keys(fields).forEach(function (k) { var el = form.elements[fields[k]]; f[k] = el ? el.value.trim() : ''; });
            if (!f.name || !f.message) { msg.className = 'hx-msg full bad'; msg.textContent = tr('hx_m_fill', 'Please fill in your name and message.'); return; }
            if (f.mobile && !/^[0-9+\-\s]{7,15}$/.test(f.mobile)) { msg.className = 'hx-msg full bad'; msg.textContent = tr('hx_m_phone', 'Please enter a valid mobile number.'); return; }
            var old = btn.innerHTML; btn.disabled = true; btn.textContent = tr('hx_sending', 'Sending...');
            sendEnquiry(type, f).then(function (ok) {
                btn.disabled = false; btn.innerHTML = old;
                if (ok) { msg.className = 'hx-msg full ok'; msg.textContent = tr('hx_m_ok', 'Thank you! Your message has been sent. We will contact you soon.'); form.reset(); }
                else { msg.className = 'hx-msg full bad'; msg.textContent = tr('hx_m_fail', 'Sorry, we could not send your message. Please call us on 9716938334.'); }
            });
        });
    }

    function extras() {
        // WhatsApp button had no phone number
        var chat = document.querySelector('.chat-btn');
        if (chat) chat.href = 'https://wa.me/919716938334?text=' + encodeURIComponent('Hello Dhami Group, I want to know more.');

        // Partners page: logo cards
        var pp = document.getElementById('panel-partners');
        if (pp && !pp.querySelector('.hx-cards')) {
            var d = document.createElement('div'); d.className = 'hx-cards';
            d.innerHTML = [['fa-brands fa-salesforce', 'Salesforce', 'CRM and automation platform'], ['fa-solid fa-network-wired', 'SAP Business One', 'ERP for growing businesses'],
                ['fa-brands fa-aws', 'AWS', 'Cloud infrastructure'], ['fa-solid fa-seedling', 'Green Technology', 'Sustainability alliances']]
                .map(function (p) { return '<div class="hx-pcard"><div class="ic"><i class="' + p[0] + '"></i></div><div><b>' + p[1] + '</b><small>' + p[2] + '</small></div></div>'; }).join('');
            pp.appendChild(d);
            annotate(d);
        }

        // Support page: contact cards
        var sp = document.getElementById('panel-support');
        if (sp && !sp.querySelector('.hx-cards')) {
            var s = document.createElement('div'); s.className = 'hx-cards';
            s.innerHTML = '<a class="hx-pcard" href="tel:+919716938334"><div class="ic"><i class="fa-solid fa-phone"></i></div><div><b>Call us</b><small>9716938334 / 8586888178</small></div></a>' +
                '<a class="hx-pcard" href="mailto:pspujari88@gmail.com"><div class="ic"><i class="fa-solid fa-envelope"></i></div><div><b>Email</b><small>pspujari88@gmail.com</small></div></a>' +
                '<a class="hx-pcard" href="https://wa.me/919716938334" target="_blank" rel="noopener"><div class="ic"><i class="fa-brands fa-whatsapp"></i></div><div><b>WhatsApp</b><small>Chat with our team</small></div></a>';
            sp.appendChild(s);
            annotate(s);
        }

        // Contact form: save to database + e-mail (no page redirect)
        var cf = document.querySelector('.contact-form');
        if (cf) wireForm(cf, 'contact', { name: 'Name', email: 'Email', mobile: 'Mobile', message: 'Message' });

        // Enquiry page: the iframe file "salesforce-enquiry.html" is missing from the site -> use a built-in form
        var ep = document.getElementById('panel-enquire');
        var fr = ep && ep.querySelector('iframe');
        if (fr) {
            var built = false;
            var build = function () {
                if (built) return; built = true;
                var f = document.createElement('form'); f.className = 'hx-form';
                f.innerHTML = '<input type="text" name="name" placeholder="Your name *" data-i18n-placeholder="hx_ph_name" required><input type="email" name="email" placeholder="Email *" data-i18n-placeholder="hx_ph_email" required>' +
                    '<input type="tel" name="mobile" placeholder="Mobile number *" data-i18n-placeholder="hx_ph_mobile" required><input type="text" name="company" placeholder="Company (optional)" data-i18n-placeholder="hx_ph_company">' +
                    '<select name="service" class="full"><option value="">Service you are interested in</option><option>Salesforce CRM</option><option>SAP Business One</option><option>Web Services</option><option>Business Process Automation</option><option>Environmental Services</option><option>Other</option></select>' +
                    '<textarea name="message" class="full" rows="5" placeholder="Tell us about your requirement *" data-i18n-placeholder="hx_ph_msg" required></textarea>' +
                    '<button type="submit" class="full">Send Enquiry</button>';
                fr.parentNode.replaceChild(f, fr);
                wireForm(f, 'enquiry', { name: 'name', email: 'email', mobile: 'mobile', company: 'company', service: 'service', message: 'message' });
                annotate(f);
            };
            fetch(fr.getAttribute('src'), { method: 'HEAD' }).then(function (r) { if (!r.ok) build(); }).catch(build);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
