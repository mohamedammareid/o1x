document.addEventListener('DOMContentLoaded', () => {
    const content = document.getElementById('page-content');

    // Initial fade setup
    setTimeout(() => {
        content.classList.add('fade-in');
    }, 10);

    // Attach listeners to initial links
    attachLinkListeners();

    // Handle back/forward browser buttons
    window.addEventListener('popstate', async () => {
        await loadPage(window.location.href, false);
    });

    function attachLinkListeners() {
        const links = document.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', async (e) => {
                const href = link.getAttribute('href');

                // Only intercept internal pages
                if (href && !href.startsWith('#') && !href.startsWith('mailto:') && !link.target) {
                    e.preventDefault();
                    await loadPage(href, true);
                }
            });
        });
    }

    async function loadPage(url, pushState = true) {
        // Fade out
        content.classList.remove('fade-in');
        content.classList.add('fade-out');

        try {
            // Fetch new content
            const response = await fetch(url);
            const html = await response.text();

            // Parse HTML
            const parser = new DOMParser();
            const newDoc = parser.parseFromString(html, 'text/html');

            // Wait for fade out animation to finish (at least partially)
            await new Promise(resolve => setTimeout(resolve, 400));

            // Swap Content
            const newContent = newDoc.getElementById('page-content').innerHTML;
            content.innerHTML = newContent;
            document.title = newDoc.title;

            // Re-attach listeners to new links
            attachLinkListeners();

            // Update URL
            if (pushState) {
                history.pushState({}, '', url);
            }

            // Fade in
            // Force reflow/repaint to ensure transition triggers
            void content.offsetWidth;
            content.classList.remove('fade-out');
            content.classList.add('fade-in');

        } catch (error) {
            console.error('Error loading page:', error);
            // Fallback to normal navigation if fetch fails
            window.location.href = url;
        }
    }
});
