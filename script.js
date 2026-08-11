/* =====================================================
   SKILL WINGS ACADEMY — SCRIPT
   ===================================================== */

const WA_NUMBER = "919976461455";
function waLink(message){
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
}

/* ---------- COURSE DATA ---------- */
const courses = [
  { std:"12th", num:"12", img:"12th.jpeg", boards:[
      {label:"MATRIC", msg:"Hi,\nI am interested in 12th Standard Matric Coaching Class.\nCan you please share the course details."}
  ]},
  { std:"10th", num:"10", img:"10th.jpeg", boards:[
      {label:"MATRIC", msg:"Hi,\nI am interested in 10th Standard Matric Coaching Class.\nCan you please share the course details?"},
      {label:"CBSE",   msg:"Hi,\nI am interested in 10th Standard CBSE Coaching Class.\nCan you please share the course details?"}
  ]},
  { std:"11th", num:"11", img:"11th.jpeg", boards:[
      {label:"MATRIC", msg:"Hi,\nI am interested in 11th Standard Matric Coaching Class.\nCan you please share the course details."}
  ]},
  { std:"9th",  num:"9", img:"9th.jpeg", boards:[
      {label:"MATRIC", msg:"Hi,\nI am interested in 9th Standard Matric Coaching Class.\nCan you please share the course details?"},
      {label:"CBSE",   msg:"Hi,\nI am interested in 9th Standard CBSE Coaching Class.\nCan you please share the course details?"}
  ]},
  { std:"7th & 8th", num:"7&8", img:"8th.jpeg", subtitle:"Mathematics Only", boards:[
      {label:"MATHEMATICS", msg:"Hi,\nI am interested in Mathematics Coaching for 7th & 8th Standard.\nCan you please share the course details?"}
  ]}
];

function buildCourseCards(){
  const track = document.getElementById('coursesTrack');
  if(!track) return;
  let html = '';
  courses.forEach((c, i) => {
    html += `
    <div class="course-card" data-aos="fade-up" data-aos-delay="${(i%4)*80}">
      <div class="course-top-img-wrap">
        <div class="course-img-overlay"></div>
        <img src="${c.img}" alt="${c.std} Standard" class="course-top-img" loading="lazy">
      </div>
      <div class="course-body">
        <h3 class="course-title">${c.std} Standard${c.subtitle ? `<span class="course-subtitle">${c.subtitle}</span>` : ''}</h3>
        <div class="course-buttons">
          ${c.boards.map(b => `
            <a href="${waLink(b.msg)}" target="_blank" class="course-btn">
              <span class="btn-shine"></span>
              <i class="fa-brands fa-whatsapp"></i> ${b.label}
            </a>`).join('')}
        </div>
      </div>
    </div>`;
  });
  track.innerHTML = html;
}
buildCourseCards();

/* ---------- HORIZONTAL SCROLL MOUSE WHEEL ---------- */
const scrollWrapper = document.querySelector('.courses-scroll-wrapper');
if (scrollWrapper) {
  scrollWrapper.addEventListener('wheel', (evt) => {
    if (evt.deltaX !== 0) return;
    const atLeft = scrollWrapper.scrollLeft <= 0;
    const atRight = Math.ceil(scrollWrapper.scrollLeft + scrollWrapper.clientWidth) >= scrollWrapper.scrollWidth;
    if ((evt.deltaY > 0 && !atRight) || (evt.deltaY < 0 && !atLeft)) {
      evt.preventDefault();
      scrollWrapper.scrollBy({ left: Math.sign(evt.deltaY) * 320, behavior: 'smooth' });
    }
  });
}

/* ---------- LOADER ---------- */
document.body.style.overflow = 'hidden';

// Add background particles
const loaderParticles = document.getElementById('loaderParticles');
if(loaderParticles){
  const pCount = window.innerWidth < 768 ? 10 : 20; // Optimized particle count
  for(let i=0; i<pCount; i++){
    let p = document.createElement('div');
    p.classList.add('l-particle');
    p.style.left = Math.random() * 100 + '%';
    p.style.top = Math.random() * 100 + '%';
    let size = Math.random() * 3 + 1;
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    loaderParticles.appendChild(p);
    
    gsap.to(p, {
      y: `-=${Math.random() * 100 + 50}`,
      x: `+=${(Math.random() - 0.5) * 50}`,
      opacity: Math.random() * 0.6 + 0.2,
      duration: Math.random() * 3 + 2,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      delay: Math.random() * 2
    });
  }
}

// Add orbiting sparkles
const loaderSparkles = document.getElementById('loaderSparkles');
if(loaderSparkles){
  for(let i=0; i<4; i++){ // Optimized to 4
    let s = document.createElement('div');
    s.classList.add('sparkle');
    loaderSparkles.appendChild(s);
    gsap.set(s, { transformOrigin: "50px 50px", x: 50, y: 50 });
    gsap.to(s, {
      rotation: 360,
      duration: 3 + i,
      repeat: -1,
      ease: "linear"
    });
  }
}

window.addEventListener('load', () => {
  const tl = gsap.timeline();
  
  // Logo animation
  tl.to('#loaderLogo', { y: -10, duration: 1.5, repeat: -1, yoyo: true, ease: "sine.inOut" }, 0);
  tl.to('#loaderLogo', { boxShadow: "0 0 30px rgba(255,255,255,0.6)", duration: 1.5, repeat: -1, yoyo: true, ease: "sine.inOut" }, 0);
  
  // Reveal elements
  tl.to('#loaderAcademy', { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.1);
  tl.to('.quote-word', { opacity: 1, y: 0, stagger: 0.05, duration: 0.4, ease: "back.out(1.5)" }, 0.2);
  tl.to('.loader-feature', { opacity: 1, scale: 1, stagger: 0.1, duration: 0.4, ease: "back.out(2)" }, 0.4);
  tl.to('.loader-feature', { y: -5, duration: 1, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: 0.2 }, 0.8);
  tl.to('#loaderBottom', { opacity: 1, duration: 0.5, ease: "power2.inOut" }, 0.5);

  // Typing effect texts
  const texts = ["Preparing Your Learning Journey...", "Building Bright Futures..."];
  let textIndex = 0;
  const loaderText = document.getElementById('loaderText');
  
  function typeText(text, i, cb) {
    if(!document.getElementById('loader') || document.getElementById('loader').classList.contains('loader-hide')) return;
    if (i < text.length) {
      loaderText.innerHTML = text.substring(0, i + 1) + '<span style="border-right: 2px solid #F9D423; margin-left: 2px; animation: loaderBlink 0.7s infinite step-end;"></span>';
      setTimeout(() => typeText(text, i + 1, cb), 20); // Faster typing
    } else {
      setTimeout(cb, 600);
    }
  }
  
  function runTyping() {
    if(document.getElementById('loader') && !document.getElementById('loader').classList.contains('loader-hide')){
      typeText(texts[textIndex], 0, () => {
        textIndex = (textIndex + 1) % texts.length;
        gsap.to(loaderText, {opacity: 0, duration: 0.2, onComplete: () => {
          gsap.to(loaderText, {opacity: 1, duration: 0.2});
          runTyping();
        }});
      });
    }
  }
  gsap.to(loaderText, {opacity: 1, duration: 0.3, onComplete: runTyping}, 0.3);

  // Optimized Progress Bar using requestAnimationFrame (Max 1.2s)
  const fill = document.getElementById('loaderFill');
  let startTime = Date.now();
  let maxDuration = 1200; 
  
  function updateProgress() {
    let elapsed = Date.now() - startTime;
    let progress = Math.min((elapsed / maxDuration) * 100, 100);
    
    if(document.readyState === 'complete' && progress < 100) {
       progress += 5; // Fast forward if assets loaded
       progress = Math.min(progress, 100);
    }
    
    if(fill) fill.style.width = progress + '%';
    
    if(progress >= 100) {
      gsap.to('#loader', {opacity: 0, duration: 0.4, ease: "power2.inOut", onComplete: () => {
        const loaderElem = document.getElementById('loader');
        if(loaderElem) loaderElem.classList.add('loader-hide');
        document.body.style.overflow = 'auto';
        initHeroAnimation();
      }});
    } else {
      requestAnimationFrame(updateProgress);
    }
  }
  requestAnimationFrame(updateProgress);
});

/* ---------- AOS ---------- */
AOS.init({ duration:800, once:true, easing:'ease-out-cubic', offset:60 });

/* ---------- NAVBAR ---------- */
const navbar = document.getElementById('navbar');
function handleNavScroll(){
  if(window.scrollY > 40){ navbar.classList.add('nav-scrolled'); }
  else{ navbar.classList.remove('nav-scrolled'); }
}
window.addEventListener('scroll', handleNavScroll);
handleNavScroll();

/* ---------- HAMBURGER ---------- */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  mobileMenu.classList.toggle('open');
});
document.querySelectorAll('.mobile-link').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    mobileMenu.classList.remove('open');
  });
});

/* ---------- BACK TO TOP ---------- */
const backToTop = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  if(window.scrollY > 600){ backToTop.classList.add('show'); }
  else{ backToTop.classList.remove('show'); }
});
backToTop.addEventListener('click', () => {
  window.scrollTo({ top:0, behavior:'smooth' });
});

/* ---------- RIPPLE EFFECT ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-magnetic, .course-btn');
  if(!btn) return;
  const rect = btn.getBoundingClientRect();
  const ripple = document.createElement('span');
  const size = Math.max(rect.width, rect.height);
  ripple.classList.add('ripple');
  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = (e.clientX - rect.left - size/2) + 'px';
  ripple.style.top = (e.clientY - rect.top - size/2) + 'px';
  btn.style.position = 'relative';
  btn.appendChild(ripple);
  setTimeout(()=> ripple.remove(), 650);
});

/* ---------- MAGNETIC BUTTON HOVER ---------- */
if(window.matchMedia('(hover: hover) and (pointer: fine)').matches){
  document.querySelectorAll('.btn-magnetic').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width/2;
      const y = e.clientY - rect.top - rect.height/2;
      btn.style.transform = `translate(${x*0.18}px, ${y*0.35}px) translateY(-4px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

/* ---------- CURSOR GLOW ---------- */
const cursorGlow = document.getElementById('cursorGlow');
if(cursorGlow){
  window.addEventListener('mousemove', (e) => {
    cursorGlow.style.left = e.clientX + 'px';
    cursorGlow.style.top = e.clientY + 'px';
  });
}

/* ---------- PARTICLES ---------- */
function createParticles(){
  const container = document.getElementById('particles');
  if(!container) return;
  const count = window.innerWidth < 768 ? 14 : 26;
  for(let i=0; i<count; i++){
    const p = document.createElement('div');
    p.classList.add('particle');
    const size = Math.random()*4 + 3;
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.left = Math.random()*100 + '%';
    p.style.top = Math.random()*100 + '%';
    container.appendChild(p);
    gsap.to(p, {
      y: `-=${Math.random()*120+60}`,
      x: `+=${(Math.random()-0.5)*80}`,
      opacity: Math.random()*0.5+0.2,
      duration: Math.random()*6+6,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      delay: Math.random()*3
    });
  }
}
createParticles();

/* ---------- MOUSE PARALLAX ON HERO BLOBS ---------- */
const heroSection = document.querySelector('.hero-section');
if(heroSection && window.matchMedia('(hover: hover) and (pointer: fine)').matches){
  heroSection.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth - 0.5);
    const y = (e.clientY / window.innerHeight - 0.5);
    gsap.to('.blob-1', { x: x*40, y: y*40, duration:1.2, ease:'power2.out' });
    gsap.to('.blob-2', { x: x*-30, y: y*-30, duration:1.2, ease:'power2.out' });
    gsap.to('.blob-3', { x: x*25, y: y*-25, duration:1.2, ease:'power2.out' });
  });
}

/* ---------- GSAP HERO TIMELINE ---------- */
function initHeroAnimation(){
  if(typeof gsap === 'undefined') return;
  const tl = gsap.timeline({ defaults:{ ease:'power3.out' } });
  tl.from('#heroEyebrow', { opacity:0, y:-20, duration:.6 })
    .from('#heroHeading', { opacity:0, y:30, duration:.8 }, "-=0.3")
    .from('#heroQuote', { opacity:0, duration:.8 }, "-=0.3")
    .from('#heroBadges .badge-pill', { opacity:0, y:15, stagger:0.08, duration:.5 }, "-=0.3")
    .from('#heroButtons a', { opacity:0, y:30, scale:.9, stagger:0.15, duration:.6, ease:'back.out(1.7)' }, "-=0.2");
}

/* ---------- GSAP SCROLL TRIGGER FOR SECTIONS (subtle) ---------- */
if(typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined'){
  gsap.registerPlugin(ScrollTrigger);
  gsap.utils.toArray('.section-heading').forEach(h => {
    gsap.from(h, {
      scrollTrigger:{ trigger:h, start:'top 85%' },
      opacity:0, y:30, duration:.8, ease:'power3.out'
    });
  });
}

/* ---------- SMOOTH ANCHOR SCROLL OFFSET ---------- */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e){
    const id = this.getAttribute('href');
    if(id.length > 1){
      const target = document.querySelector(id);
      if(target){
        e.preventDefault();
        const offset = 90;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior:'smooth' });
      }
    }
  });
});

/* ---------- THEME TOGGLE ---------- */
const themeToggleBtns = document.querySelectorAll('.theme-toggle-btn');
const currentTheme = localStorage.getItem('theme');

if (currentTheme === 'dark') {
  document.body.classList.add('dark-mode');
  themeToggleBtns.forEach(btn => {
    btn.innerHTML = '<i class="fa-solid fa-sun"></i>';
  });
}

themeToggleBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    let theme = 'light';
    if (document.body.classList.contains('dark-mode')) {
      theme = 'dark';
      themeToggleBtns.forEach(b => b.innerHTML = '<i class="fa-solid fa-sun"></i>');
    } else {
      themeToggleBtns.forEach(b => b.innerHTML = '<i class="fa-solid fa-moon"></i>');
    }
    localStorage.setItem('theme', theme);
  });
});
