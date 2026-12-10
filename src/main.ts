import './index.css';
import { initTheme } from './theme';
import { initTelegramPromo } from './telegram-promo';
import { initMobileMenu } from './navigation';
import { inject } from '@vercel/analytics';

inject();
initTelegramPromo();

interface Post {
  id: string;
  platform?: 'whatsapp' | 'telegram';
  title: string;
  description: string;
  image: string;
  category: string;
  keywords?: string[];
  trending?: boolean;
}

async function fetchPosts() {
  try {
    const url = `${window.location.origin}/posts/index.json`;
    const response = await fetch(url);
    if (!response.ok) return [];
    return await response.json() as Post[];
  } catch (error) {
    console.error('Error fetching posts:', error);
    return [];
  }
}

async function fetchTelegramPosts() {
  try {
    const url = `${window.location.origin}/telegram/index.json`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json() as Post[];
    return data.map(post => ({ ...post, platform: 'telegram' as const }));
  } catch (error) {
    console.error('Error fetching Telegram posts:', error);
    return [];
  }
}

function createPostCard(post: Post, isTrending = false) {
  const isTelegram = post.platform === 'telegram';
  const card = document.createElement('div');
  card.className = isTrending 
    ? 'premium-card group w-[84vw] max-w-[340px] sm:w-[360px] md:w-[380px] shrink-0 snap-center p-5 sm:p-6' 
    : 'premium-card group p-5 sm:p-6';

  const accentTextClass = isTelegram ? 'text-sky-400' : 'text-emerald-400';
  const titleHoverClass = isTelegram ? 'group-hover:text-sky-500' : 'group-hover:text-emerald-600';
  const btnHoverClass = isTelegram
    ? 'hover:bg-slate-900 dark:hover:bg-sky-600'
    : 'hover:bg-slate-900 dark:hover:bg-emerald-600';
  const iconHoverClass = isTelegram ? 'group-hover/btn:bg-sky-500' : 'group-hover/btn:bg-emerald-500';
  const platformBadge = isTelegram
    ? `<span class="px-3 py-1 rounded-full bg-sky-500 text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shadow-md flex items-center gap-1">
        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
        Telegram
      </span>`
    : '';
  const ctaLabel = isTelegram ? 'Explore Telegram' : 'Explore Groups';
  
  card.innerHTML = `
    <div class="aspect-[16/10] overflow-hidden relative rounded-[1.25rem] sm:rounded-[1.5rem] mb-4 sm:mb-6">
      <img 
        src="${post.image}" 
        alt="${post.title}" 
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      
      <!-- Quick Preview Overlay (Hover on Desktop) -->
      <div class="hidden md:flex absolute inset-0 bg-slate-900/90 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-500 flex-col justify-center p-6 text-white z-10 pointer-events-none group-hover:pointer-events-auto">
        <div class="mb-4">
          <span class="text-[10px] font-bold uppercase tracking-[0.2em] ${accentTextClass} mb-1.5 block">Community Preview</span>
          <p class="text-xs sm:text-sm leading-relaxed text-slate-200 line-clamp-4 font-medium">${post.description}</p>
        </div>
        <div class="space-y-2">
          <span class="text-[10px] font-bold uppercase tracking-[0.2em] ${accentTextClass} mb-1 block">Highlights</span>
          <div class="flex flex-wrap gap-1.5">
            ${post.keywords ? post.keywords.slice(0, 4).map(k => `
              <span class="px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/10 text-[10px] font-bold">
                ${k}
              </span>
            `).join('') : `
              <span class="px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/10 text-[10px] font-bold">Verified Links</span>
              <span class="px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/10 text-[10px] font-bold">Active Chat</span>
            `}
          </div>
        </div>
      </div>

      <div class="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap gap-1.5 z-20">
        <span class="px-3 sm:px-4 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-900 dark:text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shadow-md">
          ${post.category}
        </span>
        ${platformBadge}
        ${isTrending ? `
          <span class="px-3 py-1 rounded-full bg-emerald-500 text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shadow-md flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4-4-4"/><path d="M3 3.412C3 2.632 3.632 2 4.412 2H20c.78 0 1.412.632 1.412 1.412v17.176c0 .78-.632 1.412-1.412 1.412H4.412C3.632 22 3 21.368 3 20.588V3.412Z"/><path d="M8 11h8"/><path d="M8 15h8"/><path d="M8 7h1"/></svg>
            Trending
          </span>
        ` : ''}
      </div>
    </div>
    <div class="px-1">
      <h3 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-2 sm:mb-3 font-display ${titleHoverClass} transition-colors leading-tight">
        ${post.title}
      </h3>
      <p class="text-slate-500 dark:text-slate-400 text-sm sm:text-base leading-relaxed mb-4 sm:mb-6 line-clamp-2 font-medium">
        ${post.description}
      </p>
      
      <!-- Quick Tags -->
      <div class="flex flex-wrap gap-1.5 sm:gap-2 mb-5 sm:mb-8">
        ${post.keywords ? post.keywords.slice(0, 3).map(k => `
          <span class="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider border border-slate-200/50 dark:border-slate-700/50">
            #${k}
          </span>
        `).join('') : ''}
      </div>

      <a 
        href="/post.html?id=${post.id}" 
        class="inline-flex items-center justify-between w-full min-h-[48px] py-3.5 px-5 sm:px-6 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold ${btnHoverClass} hover:text-white transition-all duration-300 group/btn active:scale-[0.98]"
      >
        <span>${ctaLabel}</span>
        <div class="w-8 h-8 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm ${iconHoverClass} transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="text-slate-900 dark:text-white group-hover/btn:text-white transform group-hover/btn:translate-x-0.5 transition-all"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </div>
      </a>
    </div>
  `;
  
  return card;
}

async function init() {
  const postsGrid = document.getElementById('posts-grid');
  const telegramGrid = document.getElementById('telegram-grid');
  const trendingGrid = document.getElementById('trending-grid');
  const searchInput = document.getElementById('search-input') as HTMLInputElement;
  const categoryBtns = document.querySelectorAll('.category-btn');
  const bottomNavLinks = document.querySelectorAll('.bottom-nav-link');
  
  let allPosts: Post[] = [];
  let telegramPosts: Post[] = [];
  let currentCategory = 'All';
  let searchQuery = '';

  const filterList = (list: Post[], applyCategory: boolean) => {
    const searchLower = searchQuery.toLowerCase();
    return list.filter(post => {
      const matchesCategory = !applyCategory || currentCategory === 'All' || post.category === currentCategory;
      const matchesSearch =
        !searchLower ||
        post.title.toLowerCase().includes(searchLower) ||
        post.description.toLowerCase().includes(searchLower) ||
        Boolean(post.keywords && post.keywords.some(k => k.toLowerCase().includes(searchLower)));
      return matchesCategory && matchesSearch;
    });
  };

  const renderTrending = () => {
    const trendingContainer = document.getElementById('trending-container');
    if (!trendingGrid) return;
    const trendingPosts = [...allPosts, ...telegramPosts].filter(p => p.trending);
    if (trendingContainer) {
      trendingContainer.classList.toggle('hidden', trendingPosts.length === 0);
    }
    trendingGrid.innerHTML = '';
    trendingPosts.forEach(post => {
      trendingGrid.appendChild(createPostCard(post, true));
    });
  };

  const renderPosts = () => {
    if (postsGrid) {
      const filteredPosts = filterList(allPosts, true);
      postsGrid.innerHTML = '';
      if (filteredPosts.length === 0) {
        postsGrid.innerHTML = `
          <div class="col-span-full py-20 text-center">
            <div class="w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-slate-400 dark:text-slate-600"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            <h3 class="text-lg font-bold text-slate-900 dark:text-white">No WhatsApp groups found</h3>
            <p class="text-slate-500 dark:text-slate-400">Try adjusting your search or category filters.</p>
          </div>
        `;
      } else {
        filteredPosts.forEach(post => {
          postsGrid.appendChild(createPostCard(post));
        });
      }
    }

    if (telegramGrid) {
      const filteredTelegram = filterList(telegramPosts, false);
      telegramGrid.innerHTML = '';
      if (filteredTelegram.length === 0) {
        telegramGrid.innerHTML = `
          <div class="col-span-full py-16 text-center">
            <p class="text-slate-500 dark:text-slate-400">No Telegram communities matched your search.</p>
          </div>
        `;
      } else {
        filteredTelegram.forEach(post => {
          telegramGrid.appendChild(createPostCard(post));
        });
      }
    }
  };

  // Fetch and initial render
  initTheme();
  initMobileMenu();
  const [fetchedWhatsApp, fetchedTelegram] = await Promise.all([
    fetchPosts(),
    fetchTelegramPosts(),
  ]);
  allPosts = fetchedWhatsApp.filter(p => p.platform !== 'telegram');
  const inlineTelegram = fetchedWhatsApp
    .filter(p => p.platform === 'telegram')
    .map(p => ({ ...p, platform: 'telegram' as const }));
  telegramPosts = [...fetchedTelegram, ...inlineTelegram];

  renderTrending();
  renderPosts();

  // Bottom navigation active state
  bottomNavLinks.forEach(link => {
    link.addEventListener('click', () => {
      const section = link.getAttribute('data-nav-section');
      bottomNavLinks.forEach(item => {
        item.classList.remove(
          'text-emerald-600',
          'dark:text-emerald-400',
          'text-sky-500',
          'dark:text-sky-400',
          'font-semibold',
        );
        item.classList.add('text-slate-500', 'dark:text-slate-400', 'font-medium');
      });
      link.classList.remove('text-slate-500', 'dark:text-slate-400', 'font-medium');
      if (section === 'telegram') {
        link.classList.add('text-sky-500', 'dark:text-sky-400', 'font-semibold');
      } else {
        link.classList.add('text-emerald-600', 'dark:text-emerald-400', 'font-semibold');
      }
    });
  });

  // Trending Navigation
  const trendingPrev = document.getElementById('trending-prev');
  const trendingNext = document.getElementById('trending-next');
  if (trendingPrev && trendingNext && trendingGrid) {
    trendingNext.addEventListener('click', () => {
      const scrollAmount = Math.min(380, window.innerWidth * 0.82);
      trendingGrid.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });
    trendingPrev.addEventListener('click', () => {
      const scrollAmount = Math.min(380, window.innerWidth * 0.82);
      trendingGrid.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    });
  }

  // Search event
  searchInput?.addEventListener('input', (e) => {
    searchQuery = (e.target as HTMLInputElement).value;
    renderPosts();
  });

  document.getElementById('search-button')?.addEventListener('click', () => {
    renderPosts();
  });

  document.getElementById('search-button-mobile')?.addEventListener('click', () => {
    renderPosts();
  });

  // Category events
  categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryBtns.forEach(b => {
        b.classList.remove('bg-emerald-600', 'text-white', 'shadow-md', 'shadow-emerald-200', 'bg-slate-900');
        b.classList.add('bg-white', 'dark:bg-slate-900', 'border', 'border-slate-200', 'dark:border-slate-800', 'text-slate-600', 'dark:text-slate-400');
      });
      
      btn.classList.remove('bg-white', 'dark:bg-slate-900', 'border', 'border-slate-200', 'dark:border-slate-800', 'text-slate-600', 'dark:text-slate-400');
      btn.classList.add('bg-emerald-600', 'text-white', 'shadow-md', 'shadow-emerald-200');
      
      currentCategory = btn.getAttribute('data-category') || 'All';
      renderPosts();
    });
  });
}

window.addEventListener('load', init);
