document.addEventListener('DOMContentLoaded', () => {
    const content = document.getElementById('page-content');

    // =================================================================
    // 1. INITIALIZATION & ANIMATION HANDLERS
    // =================================================================

    // Run this immediately on load, and AFTER every page navigation
    function initPageScripts() {
        initNumberCounters();
        initSmoothDropdowns();
    }

    // Initial fade in on site load
    setTimeout(() => {
        content.classList.add('fade-in');
        initPageScripts();
    }, 50);

    // SMOOTH NUMBER COUNTER (Impact Section)
    function initNumberCounters() {
        const numbers = document.querySelectorAll('.impact-number');
        if (numbers.length === 0) return;

        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateValue(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        numbers.forEach(num => observer.observe(num));
    }

    function animateValue(obj) {
        const rawText = obj.innerText;
        // Extract number and suffix
        const target = parseInt(rawText.replace(/,/g, '').replace(/\D/g, ''));
        const suffix = rawText.replace(/[0-9]/g, ''); 
        
        let startTimestamp = null;
        const duration = 2000; // Slower, smoother 2s animation

        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            
            // EaseOutExpo function for premium feel
            const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            
            obj.innerText = Math.floor(easeProgress * target) + suffix;

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    // SMOOTH DROPDOWN ANIMATION (<details>)
    function initSmoothDropdowns() {
        const details = document.querySelectorAll('details.learn-more-dropdown, details.faq-item');
        
        details.forEach((detail) => {
            const summary = detail.querySelector('summary');
            const content = detail.querySelector('.dropdown-content, .faq-content');

            summary.addEventListener('click', (e) => {
                e.preventDefault();

                // Closing
                if (detail.hasAttribute('open')) {
                    const startHeight = content.offsetHeight;
                    content.style.height = `${startHeight}px`;
                    content.style.overflow = 'hidden';
                    
                    // Force reflow to enable transition
                    requestAnimationFrame(() => {
                        content.style.transition = 'height 0.3s ease';
                        content.style.height = '0px';
                    });

                    content.addEventListener('transitionend', function handler() {
                        detail.removeAttribute('open');
                        content.style.height = '';
                        content.style.overflow = '';
                        content.style.transition = '';
                        content.removeEventListener('transitionend', handler);
                    });
                } 
                // Opening
                else {
                    detail.setAttribute('open', '');
                    const targetHeight = content.scrollHeight;
                    content.style.height = '0px';
                    content.style.overflow = 'hidden';
                    content.style.transition = 'height 0.3s ease';
                    
                    requestAnimationFrame(() => {
                        content.style.height = `${targetHeight}px`;
                    });

                    content.addEventListener('transitionend', function handler() {
                        content.style.height = ''; // Remove fixed height so it can grow if needed
                        content.style.overflow = '';
                        content.style.transition = '';
                        content.removeEventListener('transitionend', handler);
                    });
                }
            });
        });
    }


    // =================================================================
    // 2. NAVIGATION LOGIC (Single Page Application)
    // =================================================================

    // Event Delegation for Links
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        
        // Filter out non-internal links
        if (!link || !link.href || link.target === '_blank' || 
            e.ctrlKey || e.metaKey || 
            link.getAttribute('href').startsWith('#') || 
            link.getAttribute('href').startsWith('mailto:') ||
            link.origin !== window.location.origin) {
            return;
        }

        e.preventDefault();
        loadPage(link.href, true);
    });

    // Handle Back/Forward buttons
    window.addEventListener('popstate', () => {
        loadPage(window.location.href, false);
    });

    async function loadPage(url, pushState = true) {
        // 1. Fade Out
        content.classList.remove('fade-in');
        content.classList.add('fade-out');

        try {
            if (pushState) history.pushState(null, '', url);

            // 2. Fetch new content while animation plays
            const [response] = await Promise.all([
                fetch(url),
                new Promise(resolve => setTimeout(resolve, 400)) // Wait 400ms for CSS fade-out
            ]);

            if (!response.ok) throw new Error('Network error');
            const html = await response.text();
            
            // 3. Parse HTML
            const parser = new DOMParser();
            const newDoc = parser.parseFromString(html, 'text/html');
            const newContent = newDoc.getElementById('page-content');

            if (!newContent) throw new Error('No content found');

            // 4. Swap Content
            // We scroll immediately before showing content to prevent footer jumps
            window.scrollTo(0, 0); 
            content.innerHTML = newContent.innerHTML;
            document.title = newDoc.title;
            
            // 5. Update Navigation State
            updateActiveNavLink(url);

            // 6. Re-initialize scripts (Important!)
            initPageScripts();

            // 7. Fade In
            content.classList.remove('fade-out');
            
            // Force browser reflow to ensure fade-in triggers properly
            void content.offsetWidth; 
            
            content.classList.add('fade-in');

        } catch (error) {
            console.error('Navigation Error:', error);
            // Fallback: Hard reload if anything breaks
            window.location.href = url;
        }
    }

    function updateActiveNavLink(currentUrl) {
        const navLinks = document.querySelectorAll('.nav-item');
        navLinks.forEach(link => {
            link.classList.remove('active');
            
            // Check strictly or for root/index mismatch
            if (link.href === currentUrl || 
               (link.getAttribute('href') === 'main.html' && currentUrl.endsWith('/'))) {
                link.classList.add('active');
            }
        });
    }
});


// Add this inside initPageScripts()
initCustomSelect();

// --- Add this Function Definition to main.js ---

function initCustomSelect() {
    const wrapper = document.querySelector('.custom-select-wrapper');
    if (!wrapper) return;

    const trigger = wrapper.querySelector('.custom-select-trigger');
    const triggerText = wrapper.querySelector('.trigger-text');
    const options = wrapper.querySelectorAll('.custom-option');
    const hiddenSelect = document.getElementById('service-real');

    // Toggle Dropdown
    trigger.addEventListener('click', (e) => {
        // Stop bubbling so the document click listener doesn't close it immediately
        e.stopPropagation(); 
        wrapper.classList.toggle('open');
    });

    // Option Click
    options.forEach(option => {
        option.addEventListener('click', (e) => {
            e.stopPropagation(); // Stop bubbling
            
            // 1. Update UI Text
            triggerText.textContent = option.textContent;
            triggerText.style.color = '#000'; // Make text darker once selected

            // 2. Update Hidden Select Value (for form submission)
            hiddenSelect.value = option.getAttribute('data-value');

            // 3. Handle Visual "Selected" State
            options.forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');

            // 4. Close Dropdown
            wrapper.classList.remove('open');
        });
    });

    // Close dropdown when clicking anywhere else on the page
    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) {
            wrapper.classList.remove('open');
        }
    });
}

// ... existing code ...

    // 1. INITIALIZATION
    function initPageScripts() {
        initNumberCounters();
        initSmoothDropdowns();
        initMobileMenu(); // <--- Add this new function call here
    }

// ... existing code ...

    // 5. MOBILE MENU LOGIC
    function initMobileMenu() {
        const menuBtn = document.querySelector('.mobile-menu-btn');
        const navLinks = document.querySelector('.nav-links');
        const links = document.querySelectorAll('.nav-item');

        // Remove old listeners to prevent stacking
        const newBtn = menuBtn.cloneNode(true);
        menuBtn.parentNode.replaceChild(newBtn, menuBtn);

        newBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            
            // Toggle icon between "Bars" and "X"
            const isOpen = navLinks.classList.contains('active');
            newBtn.innerHTML = isOpen 
                ? `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
                : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
        });

        // Close menu when a link is clicked
        links.forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                // Reset icon to bars
                newBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
            });
        });
    }

// ... rest of code ...

document.addEventListener('DOMContentLoaded', () => {
    const content = document.getElementById('page-content');

    // 1. INITIALIZATION
    function initPageScripts() {
        initNumberCounters();
        initSmoothDropdowns();
        initMobileMenu(); // <--- THIS MAKES THE BUTTON WORK
    }

    // Initial fade in
    setTimeout(() => {
        content.classList.add('fade-in');
        initPageScripts();
    }, 50);

    // =======================================================
    // MOBILE MENU LOGIC (The Fix)
    // =======================================================
    function initMobileMenu() {
        const menuBtn = document.querySelector('.mobile-menu-btn');
        const navLinks = document.querySelector('.nav-links');
        
        // Safety check: if button doesn't exist, stop
        if (!menuBtn || !navLinks) return;

        // Clone button to remove any old event listeners (prevents bugs on page switch)
        const newBtn = menuBtn.cloneNode(true);
        menuBtn.parentNode.replaceChild(newBtn, menuBtn);

        // Add Click Event
        newBtn.addEventListener('click', () => {
            // Toggle the visibility class
            navLinks.classList.toggle('active');
            
            // Check if open to swap the icon
            const isOpen = navLinks.classList.contains('active');
            
            if (isOpen) {
                // Change to "X" icon
                newBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
                // Optional: Prevent background scrolling
                document.body.style.overflow = 'hidden';
            } else {
                // Change back to "Menu" lines
                newBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
                // Re-enable background scrolling
                document.body.style.overflow = '';
            }
        });

        // Close menu when a link inside it is clicked
        const links = navLinks.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                document.body.style.overflow = '';
                // Reset icon to lines
                newBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
            });
        });
    }

    // =======================================================
    // OTHER ANIMATIONS (Counters & Dropdowns)
    // =======================================================
    function initNumberCounters() {
        const numbers = document.querySelectorAll('.impact-number');
        if (numbers.length === 0) return;
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateValue(entry.target);
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });
        numbers.forEach(num => observer.observe(num));
    }

    function animateValue(obj) {
        const rawText = obj.innerText;
        const target = parseInt(rawText.replace(/,/g, '').replace(/\D/g, ''));
        const suffix = rawText.replace(/[0-9]/g, ''); 
        let startTimestamp = null;
        const duration = 2000;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            obj.innerText = Math.floor(easeProgress * target) + suffix;
            if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    }

    function initSmoothDropdowns() {
        const details = document.querySelectorAll('details.learn-more-dropdown, details.faq-item');
        details.forEach((detail) => {
            const summary = detail.querySelector('summary');
            const content = detail.querySelector('.dropdown-content, .faq-content');
            if(!summary || !content) return; // Safety check

            // Use cloneNode to prevent duplicate listeners if re-initializing
            const newSummary = summary.cloneNode(true);
            summary.parentNode.replaceChild(newSummary, summary);

            newSummary.addEventListener('click', (e) => {
                e.preventDefault();
                if (detail.hasAttribute('open')) {
                    const startHeight = content.offsetHeight;
                    content.style.height = `${startHeight}px`;
                    content.style.overflow = 'hidden';
                    requestAnimationFrame(() => {
                        content.style.transition = 'height 0.3s ease';
                        content.style.height = '0px';
                    });
                    content.addEventListener('transitionend', function handler() {
                        detail.removeAttribute('open');
                        content.style.height = '';
                        content.style.overflow = '';
                        content.style.transition = '';
                        content.removeEventListener('transitionend', handler);
                    });
                } else {
                    detail.setAttribute('open', '');
                    const targetHeight = content.scrollHeight;
                    content.style.height = '0px';
                    content.style.overflow = 'hidden';
                    content.style.transition = 'height 0.3s ease';
                    requestAnimationFrame(() => {
                        content.style.height = `${targetHeight}px`;
                    });
                    content.addEventListener('transitionend', function handler() {
                        content.style.height = '';
                        content.style.overflow = '';
                        content.style.transition = '';
                        content.removeEventListener('transitionend', handler);
                    });
                }
            });
        });
    }

    // =======================================================
    // NAVIGATION LOGIC (SPA)
    // =======================================================
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (!link || !link.href || link.target === '_blank' || 
            e.ctrlKey || e.metaKey || 
            link.getAttribute('href').startsWith('#') || 
            link.getAttribute('href').startsWith('mailto:') ||
            link.origin !== window.location.origin) return;

        e.preventDefault();
        loadPage(link.href, true);
    });

    window.addEventListener('popstate', () => loadPage(window.location.href, false));

    async function loadPage(url, pushState = true) {
        content.classList.remove('fade-in');
        content.classList.add('fade-out');
        try {
            if (pushState) history.pushState(null, '', url);
            const [response] = await Promise.all([
                fetch(url),
                new Promise(resolve => setTimeout(resolve, 400))
            ]);
            if (!response.ok) throw new Error('Network error');
            const html = await response.text();
            const parser = new DOMParser();
            const newDoc = parser.parseFromString(html, 'text/html');
            const newContent = newDoc.getElementById('page-content');
            
            window.scrollTo(0, 0); 
            content.innerHTML = newContent.innerHTML;
            document.title = newDoc.title;
            updateActiveNavLink(url);
            
            // Re-run scripts including mobile menu
            initPageScripts();

            content.classList.remove('fade-out');
            void content.offsetWidth; 
            content.classList.add('fade-in');
        } catch (error) {
            console.error('Error:', error);
            window.location.href = url;
        }
    }

    function updateActiveNavLink(currentUrl) {
        const navLinks = document.querySelectorAll('.nav-item');
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.href === currentUrl || (link.getAttribute('href') === 'main.html' && currentUrl.endsWith('/'))) {
                link.classList.add('active');
            }
        });
    }
});
