// Section Loading System for GIS Kabupaten Demak

// Function to load section content
function loadSection(sectionName, updateHistory = true) {
    const contentContainer = document.getElementById('content-container');
    const loadingIndicator = document.getElementById('loading-indicator');
    const body = document.body;

    return new Promise((resolve, reject) => {
        try {
            // Show loading indicator
            loadingIndicator.classList.add('show');

            console.log(`Loading section: ${sectionName}`);

            // Add/remove body classes for specific sections
            body.classList.remove('map-active');
            if (sectionName === 'peta') {
                body.classList.add('map-active');
            }

            // Use XMLHttpRequest for better local file support
            const xhr = new XMLHttpRequest();
            xhr.open('GET', `sections/${sectionName}.html`, true);

            xhr.onload = function () {
                if (xhr.status >= 200 && xhr.status < 300) {
                    const html = xhr.responseText;
                    console.log(`Loaded HTML for ${sectionName}:`, html.substring(0, 100) + '...');

                    // Update content
                    contentContainer.innerHTML = html;

                    // Execute scripts in the loaded HTML
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = html;
                    const scripts = tempDiv.querySelectorAll('script');
                    scripts.forEach((script) => {
                        if (script.src) {
                            // External script
                            const newScript = document.createElement('script');
                            newScript.src = script.src;
                            document.head.appendChild(newScript);
                        } else {
                            // Inline script
                            const newScript = document.createElement('script');
                            newScript.textContent = script.textContent;
                            document.head.appendChild(newScript);
                        }
                    });

                    // Update active sidebar item
                    updateActiveSidebarItem(sectionName);

                    // Update browser history
                    if (updateHistory) {
                        history.pushState({ section: sectionName }, '', `#${sectionName}`);
                    }

                    // Initialize loaded content
                    initializeLoadedContent();

                    // Scroll to top of main content
                    document.getElementById('main-content').scrollTo({
                        top: 0,
                        behavior: 'smooth',
                    });

                    // Hide loading indicator
                    loadingIndicator.classList.remove('show');
                    resolve();
                } else {
                    throw new Error(`HTTP error! status: ${xhr.status}`);
                }
            };

            xhr.onerror = function () {
                throw new Error('Network error occurred');
            };

            xhr.send();
        } catch (error) {
            console.error('Error loading section:', error);
            contentContainer.innerHTML = `
                <div class="alert alert-danger" role="alert">
                    <h4 class="alert-heading">Error!</h4>
                    <p>Gagal memuat konten untuk section: ${sectionName}</p>
                    <p>Error: ${error.message}</p>
                    <hr>
                    <p class="mb-0">Periksa console untuk detail lebih lanjut.</p>
                </div>
            `;
            loadingIndicator.classList.remove('show');
            reject(error);
        }
    });
}

// Function to update active sidebar item
function updateActiveSidebarItem(activeSection) {
    console.log(`Updating active sidebar item to: ${activeSection}`);
    // Remove active class from all sidebar links
    document.querySelectorAll('.sidebar-link').forEach((link) => {
        link.classList.remove('active');
    });

    // Add active class to the current section link
    const activeLink = document.querySelector(`[data-section="${activeSection}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
        console.log(`Active link found and updated:`, activeLink);
    } else {
        console.warn(`Active link not found for section: ${activeSection}`);
    }
}

// Function to initialize loaded content
function initializeLoadedContent() {
    // Add fade-in animation to loaded content
    const contentContainer = document.getElementById('content-container');
    contentContainer.classList.add('fade-in');

    // Initialize animations for elements
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px',
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
            }
        });
    }, observerOptions);

    // Observe cards and other elements that should animate
    contentContainer.querySelectorAll('.card, .animate-on-scroll').forEach((el) => {
        observer.observe(el);
    });

    // Add click event listeners to buttons that load sections
    contentContainer.querySelectorAll('[onclick*="loadSection"]').forEach((btn) => {
        const onclickAttr = btn.getAttribute('onclick');
        const sectionMatch = onclickAttr.match(/loadSection\('([^']+)'\)/);
        if (sectionMatch) {
            const sectionName = sectionMatch[1];
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                loadSection(sectionName);
            });
            btn.removeAttribute('onclick'); // Remove inline onclick
        }
    });

    // Initialize chart for peta section
    if (contentContainer.querySelector('#educationChart')) {
        initializePetaChart();
    }
}

// Function to initialize the pie chart in peta section
function initializePetaChart() {
    // Chart data for pie chart - showing overall distribution
    const chartData = {
        labels: ['SD', 'SMP', 'SMA', 'SMK', 'Perguruan Tinggi'],
        data: [249, 149, 82, 48, 2],
        colors: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'],
    };

    let educationChart;

    function createChart() {
        const ctx = document.getElementById('educationChart').getContext('2d');

        if (educationChart) {
            educationChart.destroy();
        }

        educationChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: chartData.labels,
                datasets: [
                    {
                        data: chartData.data,
                        backgroundColor: chartData.colors,
                        borderColor: chartData.colors.map((color) => color.replace('0.8', '1')),
                        borderWidth: 2,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false, // Custom legend in HTML
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return (
                                    context.label + ': ' + context.parsed + ' (' + percentage + '%)'
                                );
                            },
                        },
                    },
                },
            },
        });
    }

    // Initialize chart when DOM is ready
    function initializePetaSection() {
        console.log('Initializing peta section...');

        // Wait for DOM elements to be available
        const checkElements = () => {
            const chartCanvas = document.getElementById('educationChart');

            if (chartCanvas) {
                console.log('Chart canvas found, initializing chart...');
                createChart();
                console.log('Chart initialized successfully');
            } else {
                console.log('Chart canvas not ready, retrying in 100ms...');
                setTimeout(checkElements, 100);
            }
        };

        checkElements();
    }

    initializePetaSection();
}

// Handle initial load based on URL hash
window.addEventListener('load', function () {
    console.log('Page loaded, initializing...');
    const hash = window.location.hash.substring(1); // Remove the '#'
    console.log(`URL hash: ${hash}`);
    if (hash && ['home', 'tentang', 'abstrak', 'peta', 'data', 'kontak'].includes(hash)) {
        loadSection(hash, false);
    } else {
        loadSection('home', false);
    }
});
