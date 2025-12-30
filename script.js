// ===== GLOBAL VARIABLES =====
let currentPage = 'home';
let isCartOpen = false;
let currentEventFilter = 'all';
let allBooks = [];
let filteredBooks = [];
let currentCategory = 'all';
let currentSearch = '';
let currentSort = 'default';
let appData = null;

// ===== DOM ELEMENTS =====
const mainContent = document.getElementById('main-content');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const navMenu = document.getElementById('navMenu');
const cartSidebar = document.getElementById('cartSidebar');
const cartToggle = document.getElementById('cartToggle');
const closeCart = document.getElementById('closeCart');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const cartCount = document.getElementById('cartCount');

// ===== UTILITY FUNCTIONS =====

/**
 * Format currency
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2
    }).format(amount);
}

/**
 * Create HTML element with attributes and content
 * @param {string} tag - HTML tag name
 * @param {Object} attributes - Element attributes
 * @param {string|HTMLElement|Array} content - Element content
 * @returns {HTMLElement} Created element
 */
function createElement(tag, attributes = {}, content = '') {
    const element = document.createElement(tag);
    
    // Set attributes
    Object.entries(attributes).forEach(([key, value]) => {
        if (key === 'className') {
            element.className = value;
        } else if (key === 'dataset') {
            Object.entries(value).forEach(([dataKey, dataValue]) => {
                element.dataset[dataKey] = dataValue;
            });
        } else if (key.startsWith('on') && typeof value === 'function') {
            element.addEventListener(key.substring(2).toLowerCase(), value);
        } else {
            element.setAttribute(key, value);
        }
    });
    
    // Set content
    if (typeof content === 'string') {
        element.innerHTML = content;
    } else if (content instanceof HTMLElement) {
        element.appendChild(content);
    } else if (Array.isArray(content)) {
        content.forEach(child => {
            if (child instanceof HTMLElement) {
                element.appendChild(child);
            } else if (typeof child === 'string') {
                element.appendChild(document.createTextNode(child));
            }
        });
    }
    
    return element;
}

/**
 * Show notification as pop up disappear after 5 sec
 * @param {string} message - Notification message
 * @param {string} type - Notification type (success, error, info, warning)
 */
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = createElement('div', {
        className: `notification notification-${type}`
    }, message);
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 10);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.style.transform = 'translateX(120%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

/**
 * Debounce function execution for search input 
 * avoids running function every keystroke
 * @param {Function} func - Function to debounce
 * @param {number} wait - Debounce wait time
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// handling the navigation buttons
document.addEventListener('DOMContentLoaded', function() {
    // Get all buttons/links with data-page attribute
    // update and scroll to top 
    const pageLinks = document.querySelectorAll('[data-page]');
    
    // Add click event to each
    pageLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Get the page ID from data attribute
            const pageId = this.getAttribute('data-page');
            
            // Hide all pages
            document.querySelectorAll('.page-content').forEach(page => {
                page.classList.remove('active');
            });
            
            // Show the selected page
            const targetPage = document.getElementById(`${pageId}-page`);
            if (targetPage) {
                targetPage.classList.add('active');
            }
            
            // Update active navigation
            document.querySelectorAll('.nav-link').forEach(navLink => {
                navLink.classList.remove('active');
            });
            
            // Add active class to clicked link
            if (this.classList.contains('nav-link')) {
                this.classList.add('active');
            }
            
            // Scroll to top
            window.scrollTo(0, 0);
        });
    });
    // ===== LOGIN / SIGN UP LOGIC (jQuery Version) =====
    
    // 1. Tab Switching
    $('.auth-tab').click(function() {
        // Toggle tab styling
        $('.auth-tab').removeClass('active');
        $(this).addClass('active');

        // Toggle form visibility
        $('.auth-form').removeClass('active');
        
        // Check which button was clicked
        if ($(this).attr('id') === 'loginTabBtn') {
            $('#loginForm').addClass('active');
        } else {
            $('#signupForm').addClass('active');
        }
    });

    // 2. Handle Login Submit
    $('#loginForm').submit(function(e) {
        e.preventDefault();
        
        // Get values using jQuery .val()
        const email = $('#loginEmail').val();
        const password = $('#loginPassword').val();
        
        // Check user against JSON data (temporary - will be replaced with PHP API)
        const users = appData?.users || [];
        const foundUser = users.find(user => user.email === email && user.password === password);

        if (foundUser) {
            showNotification(`Welcome back, ${foundUser.name}!`, 'success');
            
            // Reset form
            this.reset();
            
            // Redirect to home after 1.5 seconds
            setTimeout(function() {
                // Trigger click on the Home link to navigate
                $('a[data-page="home"]').first().click();
            }, 1500);
        } else {
            showNotification('Invalid email or password.', 'error');
        }
    });

    // 3. Handle Sign Up Submit
    $('#signupForm').submit(function(e) {
        e.preventDefault();
        
        const name = $('#signupName').val();
        
        showNotification(`Account created for ${name}! Please log in.`, 'success');
        
        this.reset();
        
        // Switch to the Login tab automatically
        $('#loginTabBtn').click();
    });
});

// ===== STORAGE MANAGEMENT =====
const CART_KEY = 'sipflip_cart';

/**
 * Get cart from localStorage
 * @returns {Array} Cart items
 */
function getCart() {
    try {
        const cart = localStorage.getItem(CART_KEY);
        return cart ? JSON.parse(cart) : [];
    } catch (error) {
        console.error('Error reading cart from localStorage:', error);
        return [];
    }
}

/**
 * Save cart to localStorage
 * @param {Array} cart - Cart items
 */
function saveCart(cart) {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateCartCount();
    } catch (error) {
        console.error('Error saving cart to localStorage:', error);
    }
}

/**
 * Add item to cart
 * @param {Object} item - Item to add
 * @param {number} quantity - Quantity to add
 */
function addToCart(item, quantity = 1) {
    const cart = getCart();
    const existingItemIndex = cart.findIndex(cartItem => cartItem.id === item.id);
    
    if (existingItemIndex > -1) {
        // Update quantity if item exists
        cart[existingItemIndex].quantity += quantity;
    } else {
        // Add new item
        cart.push({
            ...item,
            quantity: quantity,
            addedAt: Date.now()
        });
    }
    
    saveCart(cart);
    
    // Update cart UI if it's open
    if (isCartOpen) {
        renderCartItems();
    }
    
    showNotification(`"${item.title}" added to cart`, 'success');
}

/**
 * Update cart item quantity
 * @param {string} itemId - Item ID
 * @param {number} quantity - New quantity
 */
function updateCartItemQuantity(itemId, quantity) {
    const cart = getCart();
    const itemIndex = cart.findIndex(item => item.id === itemId);
    
    if (itemIndex > -1) {
        if (quantity <= 0) {
            removeFromCart(itemId);
            return;
        }
        
        cart[itemIndex].quantity = quantity;
        saveCart(cart);
        
        if (isCartOpen) {
            renderCartItems();
        }
    }
}

/**
 * Remove item from cart
 * @param {string} itemId - Item ID to remove
 */
function removeFromCart(itemId) {
    const cart = getCart();
    const itemIndex = cart.findIndex(item => item.id === itemId);
    
    if (itemIndex > -1) {
        const removedItem = cart.splice(itemIndex, 1)[0];
        saveCart(cart);
        
        if (isCartOpen) {
            renderCartItems();
        }
        
        showNotification(`"${removedItem.title}" removed from cart`, 'info');
    }
}

/**
 * Calculate cart total
 * @returns {number} Total amount
 */
function calculateCartTotal() {
    const cart = getCart();
    return cart.reduce((total, item) => {
        return total + (parseFloat(item.price) * item.quantity);
    }, 0);
}

/**
 * Update cart count in UI
 */
function updateCartCount() {
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    cartCount.textContent = count;
    cartCount.style.display = count > 0 ? 'flex' : 'none';
}

/**
 * Clear cart
 */
function clearCart() {
    localStorage.removeItem(CART_KEY);
    updateCartCount();
    if (isCartOpen) {
        renderCartItems();
    }
}

// ===== CART UI FUNCTIONS =====

/**
 * Toggle cart sidebar
 * @param {boolean} show - open &close the cart
 */
function toggleCart(show) {
    const shouldShow = show !== undefined ? show : !isCartOpen;
    
    if (shouldShow) {
        cartSidebar.classList.add('open');
        isCartOpen = true;
        renderCartItems();
    } else {
        cartSidebar.classList.remove('open');
        isCartOpen = false;
    }
}

/**
 * Render cart items in sidebar update cart every change
 */
function renderCartItems() {
    const cart = getCart();
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart-message">Your cart is empty</p>';
        cartTotal.textContent = formatCurrency(0);
        return;
    }
    
    cartItems.innerHTML = '';
    
    cart.forEach(item => {
        const cartItem = createCartItemElement(item);
        cartItems.appendChild(cartItem);
    });
    
    // Update total
    const total = calculateCartTotal();
    cartTotal.textContent = formatCurrency(total);
}

/**
 * Create cart item element html
 * @param {Object} item - Cart item
 * @returns {HTMLElement} Cart item element
 */
function createCartItemElement(item) {
    const element = createElement('div', {
        className: 'cart-item',
        dataset: { id: item.id }
    });
    
    const itemContent = `
        <div class="cart-item-image">
            <i class="fas fa-book"></i>
        </div>
        <div class="cart-item-details">
            <h4 class="cart-item-title">${item.title}</h4>
            <p class="cart-item-author">${item.author}</p>
            <div class="cart-item-price">${formatCurrency(parseFloat(item.price))}</div>
            <div class="cart-item-quantity">
                <button class="quantity-btn decrease-quantity">-</button>
                <span class="quantity">${item.quantity}</span>
                <button class="quantity-btn increase-quantity">+</button>
                <button class="remove-item">Remove</button>
            </div>
        </div>
    `;
    
    element.innerHTML = itemContent;
    
    // Add event listeners to buttons
    const decreaseBtn = element.querySelector('.decrease-quantity');
    const increaseBtn = element.querySelector('.increase-quantity');
    const removeBtn = element.querySelector('.remove-item');
    
    decreaseBtn.addEventListener('click', () => {
        updateCartItemQuantity(item.id, item.quantity - 1);
    });
    
    increaseBtn.addEventListener('click', () => {
        updateCartItemQuantity(item.id, item.quantity + 1);
    });
    
    removeBtn.addEventListener('click', () => {
        removeFromCart(item.id);
    });
    
    return element;
}

// ===== NAVIGATION FUNCTIONS =====

/**
 * Toggle mobile menu
 * @param {boolean} show - Whether to show the menu
 */
function toggleMobileMenu(show) {
    const isActive = navMenu.classList.contains('active');
    const shouldShow = show !== undefined ? show : !isActive;
    
    if (shouldShow) {
        navMenu.classList.add('active');
        mobileMenuBtn.classList.add('active');
        document.body.style.overflow = 'hidden';
    } else {
        navMenu.classList.remove('active');
        mobileMenuBtn.classList.remove('active');
        document.body.style.overflow = '';
    }
}

/**
 * Switch to a different page
 * @param {string} pageId - Page ID to switch to
 */
function switchPage(pageId) {
    // Update current page
    currentPage = pageId;
    
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show selected page
    const targetPage = document.getElementById(`${pageId}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === pageId) {
            link.classList.add('active');
        }
    });
    
    // Close mobile menu if open
    if (window.innerWidth <= 768) {
        toggleMobileMenu(false);
    }
    
    // Scroll to top
    window.scrollTo(0, 0);
    
    // Load page-specific content
    loadPageContent(pageId);
}

/**
 * Load content for specific page
 * @param {string} pageId - Page ID
 */
function loadPageContent(pageId) {
    switch (pageId) {
        case 'home':
            loadFeaturedBooks();
            loadUpcomingEvents();
            break;
        case 'books':
            loadBooks();
            break;
        case 'events':
            loadEvents();
            break;
        // Other pages don't need special loading
    }
}

// ===== HOME PAGE FUNCTIONS =====

/**
 * Load and display featured books on home page
 */
async function loadFeaturedBooks() {
    const featuredBooks = document.getElementById('featuredBooks');
    if (!featuredBooks || !appData) return;
    
    try {
        featuredBooks.innerHTML = '';
        
        appData.featuredBooks.forEach(book => {
            const bookCard = createBookCardElement(book);
            featuredBooks.appendChild(bookCard);
        });
        
    } catch (error) {
        console.error('Error loading featured books:', error);
        featuredBooks.innerHTML = '<p class="error-message">Failed to load books. Please try again later.</p>';
    }
}

/**
 * Load and display upcoming events on home page
 */
async function loadUpcomingEvents() {
    const upcomingEvents = document.getElementById('upcomingEvents');
    if (!upcomingEvents || !appData) return;
    
    try {
        upcomingEvents.innerHTML = '';
        
        appData.events.upcoming.forEach(event => {
            const eventCard = createEventCardElement(event);
            upcomingEvents.appendChild(eventCard);
        });
        
    } catch (error) {
        console.error('Error loading events:', error);
        upcomingEvents.innerHTML = '<p class="error-message">Failed to load events. Please try again later.</p>';
    }
}

// ===== BOOKS PAGE FUNCTIONS =====

/**
 * Load all books for books page
 */
async function loadBooks() {
    const booksGrid = document.getElementById('booksGrid');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const noResults = document.getElementById('noResults');
    
    if (!booksGrid) return;
    
    try {
        // Show loading
        if (loadingIndicator) loadingIndicator.style.display = 'block';
        if (noResults) noResults.style.display = 'none';
        
        // Load books from PHP API
        const response = await fetch('api/get_books.php');
        if (!response.ok) {
            throw new Error('Failed to load books from server');
        }
        
        const result = await response.json();
        
        if (result.error) {
            throw new Error(result.error);
        }
        
        allBooks = result.books || [];
        filteredBooks = [...allBooks];
        renderBooks();
        
    } catch (error) {
        console.error('Error loading books:', error);
        
        // Fallback to local data if API fails
        if (appData && appData.books) {
            allBooks = appData.books;
            filteredBooks = [...allBooks];
            renderBooks();
            showNotification('Using local data. Some features may be limited.', 'warning');
        } else {
            booksGrid.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Failed to load books</h3>
                    <p>Please check your connection and try again.</p>
                    <button class="btn btn-primary" onclick="loadBooks()">Retry</button>
                </div>
            `;
        }
    } finally {
        if (loadingIndicator) loadingIndicator.style.display = 'none';
    }
}

/**
 * Render books to the grid
 */
function renderBooks() {
    const booksGrid = document.getElementById('booksGrid');
    const noResults = document.getElementById('noResults');
    
    if (!booksGrid) return;
    
    booksGrid.innerHTML = '';
    
    if (filteredBooks.length === 0) {
        if (noResults) noResults.style.display = 'block';
        return;
    }
    
    if (noResults) noResults.style.display = 'none';
    
    filteredBooks.forEach(book => {
        const bookCard = createBookCardElement(book);
        booksGrid.appendChild(bookCard);
    });
}

/**
 * Create book card element
 * @param {Object} book - Book data
 * @returns {HTMLElement} Book card element
 */
function createBookCardElement(book) {
    const card = createElement('div', {
        className: 'book-card'
    });
    
    const categoryBadge = book.category === 'new-arrivals' ? '<span class="badge new-badge">New</span>' :
                         book.category === 'secondhand' ? '<span class="badge used-badge">Used</span>' : '';
    
    const starRating = generateStarRating(book.rating);
    
    // Check if book has an image, otherwise use default icon
    const imageHTML = book.image || book.image_url ? 
        `<div class="book-image" style="background-image: url('${book.image || book.image_url}'); background-size: cover; background-position: center;">
            ${categoryBadge}
        </div>` :
        `<div class="book-image">
            ${categoryBadge}
            <i class="fas fa-book"></i>
        </div>`;
    
    card.innerHTML = `
        ${imageHTML}
        <div class="book-info">
            <h3 class="book-title">${book.title}</h3>
            <p class="book-author">by ${book.author}</p>
            <p class="book-description">${book.description}</p>
            <div class="book-rating">
                ${starRating}
                <span class="rating-text">${book.rating}/5</span>
            </div>
            <div class="book-price">${formatCurrency(parseFloat(book.price))}</div>
            <div class="book-actions">
                <button class="btn btn-primary add-to-cart">Add to Cart</button>
                <button class="btn btn-outline rent-book">Rent</button>
            </div>
        </div>
    `;
    
    // Add event listeners
    const addToCartBtn = card.querySelector('.add-to-cart');
    const rentBtn = card.querySelector('.rent-book');
    
    addToCartBtn.addEventListener('click', () => {
        addToCart(book);
    });
    
    rentBtn.addEventListener('click', () => {
        showNotification(`Rental option for "${book.title}" coming soon!`, 'info');
    });
    
    return card;
}

/**
 * Generate star rating HTML
 * @param {number} rating - Rating value (0-5)
 * @returns {string} Star rating HTML
 */
function generateStarRating(rating) {
    let stars = '';
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }
    
    if (hasHalfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }
    
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }
    
    return stars;
}

/**
 * Handle book search
 */
function handleBookSearch() {
    const searchInput = document.getElementById('bookSearch');
    if (!searchInput) return;
    
    currentSearch = searchInput.value.trim().toLowerCase();
    applyBookFilters();
}

/**
 * Handle category filter change
 */
function handleCategoryFilter() {
    const categorySelect = document.getElementById('categoryFilter');
    if (!categorySelect) return;
    
    currentCategory = categorySelect.value;
    applyBookFilters();
}

/**
 * Handle sort selection
 */
function handleSort() {
    const sortSelect = document.getElementById('sortBy');
    if (!sortSelect) return;
    
    currentSort = sortSelect.value;
    applyBookFilters();
}

/**
 * Apply all filters and sort to books
 */
function applyBookFilters() {
    // Filter by search term
    let result = allBooks;
    
    if (currentSearch) {
        result = result.filter(book =>
            book.title.toLowerCase().includes(currentSearch) ||
            book.author.toLowerCase().includes(currentSearch) ||
            book.description.toLowerCase().includes(currentSearch)
        );
    }
    
    // Filter by category
    if (currentCategory !== 'all') {
        result = result.filter(book => book.category === currentCategory);
    }
    
    // Apply sorting
    result = sortBooks(result, currentSort);
    
    filteredBooks = result;
    renderBooks();
}

/**
 * Sort books based on selected criteria
 * @param {Array} books - Books to sort
 * @param {string} sortBy - Sort criteria
 * @returns {Array} Sorted books
 */
function sortBooks(books, sortBy) {
    const sorted = [...books];
    
    switch (sortBy) {
        case 'price-low':
            sorted.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
            break;
        case 'price-high':
            sorted.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
            break;
        case 'title':
            sorted.sort((a, b) => a.title.localeCompare(b.title));
            break;
        case 'author':
            sorted.sort((a, b) => a.author.localeCompare(b.author));
            break;
        default:
            // Default sort: new arrivals first, then by rating
            sorted.sort((a, b) => {
                if (a.isNew && !b.isNew) return -1;
                if (!a.isNew && b.isNew) return 1;
                return b.rating - a.rating;
            });
    }
    
    return sorted;
}

// ===== MENU PAGE FUNCTIONS =====

/**
 * Initialize menu page functionality
 */
function initMenuPage() {
    const categoryButtons = document.querySelectorAll('.menu-category-btn');
    const categoryContents = document.querySelectorAll('.menu-category-content');
    
    categoryButtons.forEach(button => {
        button.addEventListener('click', () => {
            const category = button.dataset.category;
            
            // Update active button
            categoryButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Show selected category content
            categoryContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${category}-menu`) {
                    content.classList.add('active');
                }
            });
        });
    });
}

// ===== EVENTS PAGE FUNCTIONS =====

/**
 * Load events for events page
 */
async function loadEvents() {
    const eventsContainer = document.getElementById('eventsContainer');
    if (!eventsContainer) return;
    
    try {
        // Load events from PHP API
        const response = await fetch('api/get_events.php');
        if (!response.ok) {
            throw new Error('Failed to load events from server');
        }
        
        const result = await response.json();
        
        if (result.error) {
            throw new Error(result.error);
        }
        
        renderEvents(result.all);
        
    } catch (error) {
        console.error('Error loading events:', error);
        
        // Fallback to local data if API fails
        if (appData && appData.events) {
            renderEvents(appData.events.all);
            showNotification('Using local data. Some features may be limited.', 'warning');
        } else {
            eventsContainer.innerHTML = '<p class="error-message">Failed to load events. Please try again later.</p>';
        }
    }
}

/**
 * Render events to the container
 * @param {Array} events - Events to render
 */
function renderEvents(events) {
    const eventsContainer = document.getElementById('eventsContainer');
    if (!eventsContainer) return;
    
    // Filter events based on current filter
    let filteredEvents = events;
    if (currentEventFilter !== 'all') {
        filteredEvents = events.filter(event => event.category === currentEventFilter);
    }
    
    eventsContainer.innerHTML = '';
    
    filteredEvents.forEach(event => {
        const eventCard = createEventCardElement(event);
        eventsContainer.appendChild(eventCard);
    });
}

/**
 * Create event card element
 * @param {Object} event - Event data
 * @returns {HTMLElement} Event card element
 */
function createEventCardElement(event) {
    const eventDate = new Date(event.date);
    const month = eventDate.toLocaleString('default', { month: 'short' });
    const day = eventDate.getDate();
    
    const seatsAvailable = event.seats - event.registered;
    const isAlmostFull = seatsAvailable <= 5;
    
    const card = createElement('div', {
        className: 'event-card'
    });
    
    card.innerHTML = `
        <div class="event-date">
            <span class="month">${month}</span>
            <span class="day">${day}</span>
        </div>
        <div class="event-content">
            <h3 class="event-title">${event.title}</h3>
            <p class="event-description">${event.description}</p>
            <div class="event-meta">
                <span><i class="far fa-clock"></i> ${event.time}</span>
                <span><i class="fas fa-map-marker-alt"></i> ${event.location}</span>
            </div>
            <div class="event-info">
                <span class="seats-info ${isAlmostFull ? 'almost-full' : ''}">
                    <i class="fas fa-users"></i> ${seatsAvailable} seats available
                </span>
            </div>
            <button class="btn btn-primary btn-sm register-event">Register Now</button>
        </div>
    `;
    
    // Add event listener to register button
    const registerBtn = card.querySelector('.register-event');
    registerBtn.addEventListener('click', () => {
        openEventRegistrationModal(event);
    });
    
    return card;
}

/**
 * Handle event filter button clicks
 */
function initEventFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const filter = button.dataset.filter;
            
            // Update active button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Update filter and re-render events
            currentEventFilter = filter;
            loadEvents();
        });
    });
}

// ===== EVENT REGISTRATION MODAL =====
let currentEventForRegistration = null;

/**
 * Open event registration modal
 * @param {Object} event - Event to register for
 */
function openEventRegistrationModal(event) {
    currentEventForRegistration = event;
    
    const modal = document.getElementById('eventModal');
    const modalTitle = document.getElementById('modalEventTitle');
    const registrationForm = document.getElementById('eventRegistrationForm');
    const registrationMessage = document.getElementById('registrationMessage');
    
    if (!modal || !modalTitle) return;
    
    modalTitle.textContent = `Register for: ${event.title}`;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Clear form and message
    if (registrationForm) registrationForm.reset();
    if (registrationMessage) {
        registrationMessage.textContent = '';
        registrationMessage.className = 'form-message';
    }
}

/**
 * Close event registration modal
 */
function closeEventRegistrationModal() {
    const modal = document.getElementById('eventModal');
    if (!modal) return;
    
    modal.classList.remove('active');
    document.body.style.overflow = '';
    currentEventForRegistration = null;
}

/**
 * Handle event registration form submission
 * @param {Event} e - Form submit event
 */
async function handleEventRegistration(e) {
    e.preventDefault();
    
    const registrationMessage = document.getElementById('registrationMessage');
    if (!registrationMessage || !currentEventForRegistration) return;
    
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const guests = document.getElementById('regGuests').value;
    const comments = document.getElementById('regComments').value.trim();
    
    // Basic validation
    if (!name || !email) {
        registrationMessage.textContent = 'Please fill in all required fields.';
        registrationMessage.className = 'form-message error';
        return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        registrationMessage.textContent = 'Please enter a valid email address.';
        registrationMessage.className = 'form-message error';
        return;
    }
    
    registrationMessage.textContent = 'Processing your registration...';
    registrationMessage.className = 'form-message info';
    
    try {
        // Send to PHP API
        const formData = new FormData();
        formData.append('event_id', currentEventForRegistration.id);
        formData.append('name', name);
        formData.append('email', email);
        formData.append('phone', phone);
        formData.append('guests', guests);
        formData.append('comments', comments);
        
        const response = await fetch('api/register_event.php', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            registrationMessage.textContent = 'Registration successful! You will receive a confirmation email shortly.';
            registrationMessage.className = 'form-message success';
            
            // Close modal after 2 seconds and refresh events
            setTimeout(() => {
                closeEventRegistrationModal();
                showNotification(`Successfully registered for "${currentEventForRegistration.title}"`, 'success');
                // Refresh events to update seat counts
                if (currentPage === 'events') {
                    loadEvents();
                }
            }, 2000);
            
        } else {
            registrationMessage.textContent = result.error || 'Registration failed. Please try again.';
            registrationMessage.className = 'form-message error';
        }
        
    } catch (error) {
        console.error('Event registration error:', error);
        registrationMessage.textContent = 'Network error. Please try again later.';
        registrationMessage.className = 'form-message error';
    }
}

// ===== CONTACT PAGE FUNCTIONS =====

/**
 * Handle contact form submission
 * @param {Event} e - Form submit event
 */
async function handleContactForm(e) {
    e.preventDefault();
    
    const messageStatus = document.getElementById('contactMessageStatus');
    if (!messageStatus) return;
    
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const subject = document.getElementById('contactSubject').value.trim();
    const message = document.getElementById('contactMessage').value.trim();
    const reason = document.getElementById('contactReason').value.trim();
    
    // Basic validation
    if (!name || !email || !message) {
        messageStatus.textContent = 'Please fill in all required fields.';
        messageStatus.className = 'form-message error';
        return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        messageStatus.textContent = 'Please enter a valid email address.';
        messageStatus.className = 'form-message error';
        return;
    }
    
    // Show loading
    messageStatus.textContent = 'Sending your message...';
    messageStatus.className = 'form-message info';
    
    try {
        // Send to PHP API
        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('subject', subject);
        formData.append('message', message);
        formData.append('reason', reason);
        
        const response = await fetch('api/submit_contact.php', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            messageStatus.textContent = 'Thank you for your message! We will get back to you soon.';
            messageStatus.className = 'form-message success';
            showNotification('Message sent successfully!', 'success');
            
            // Reset form after 3 seconds
            setTimeout(() => {
                e.target.reset();
                messageStatus.textContent = '';
                messageStatus.className = 'form-message';
            }, 3000);
        } else {
            messageStatus.textContent = result.error || 'Failed to send message. Please try again.';
            messageStatus.className = 'form-message error';
        }
        
    } catch (error) {
        console.error('Contact form error:', error);
        messageStatus.textContent = 'Network error. Please try again later.';
        messageStatus.className = 'form-message error';
    }
}

// ===== NEWSLETTER FUNCTIONS =====

/**
 * Handle newsletter form submission
 * @param {Event} e - Form submit event
 */
async function handleNewsletterSubmit(e) {
    e.preventDefault();
    
    const newsletterForm = e.target;
    const newsletterMessage = document.getElementById('newsletterMessage') || 
                              newsletterForm.querySelector('.form-message');
    const newsletterEmail = document.getElementById('newsletterEmail');
    
    if (!newsletterMessage || !newsletterEmail) return;
    
    const email = newsletterEmail.value.trim();
    
    if (!email) {
        newsletterMessage.textContent = 'Please enter your email address.';
        newsletterMessage.className = 'form-message error';
        return;
    }
    
    // Simple email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        newsletterMessage.textContent = 'Please enter a valid email address.';
        newsletterMessage.className = 'form-message error';
        return;
    }
    
    // Show loading
    newsletterMessage.textContent = 'Subscribing...';
    newsletterMessage.className = 'form-message info';
    
    try {
        // Send to PHP
        const formData = new FormData();
        formData.append('newsletterEmail', email);
        
        const response = await fetch('receive.php', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            newsletterMessage.textContent = result.message;
            newsletterMessage.className = 'form-message success';
            newsletterForm.reset();
            
            showNotification('Successfully subscribed to newsletter!', 'success');
        } else {
            newsletterMessage.textContent = result.message || 'Subscription failed.';
            newsletterMessage.className = 'form-message error';
        }
        
    } catch (error) {
        console.error('Newsletter error:', error);
        newsletterMessage.textContent = 'Network error. Please try again later.';
        newsletterMessage.className = 'form-message error';
    }
}

// ===== CHECKOUT FUNCTION =====

/**
 * Handle checkout process
 */
function handleCheckout() {
    const cart = getCart();
    
    if (cart.length === 0) {
        showNotification('Your cart is empty', 'warning');
        return;
    }
    
    // Simulate checkout process
    showNotification('Processing your order...', 'info');
    
    setTimeout(() => {
        // Clear cart after "checkout"
        clearCart();
        toggleCart(false);
        showNotification('Order placed successfully! Thank you for your purchase.', 'success');
    }, 2000);
}

// ===== INITIALIZATION =====

/**
 * Load data from PHP APIs and fallback to local JSON
 */
async function loadDataFromAPIs() {
    try {
        // Try to load books from PHP API
        const booksResponse = await fetch('api/get_books.php');
        if (booksResponse.ok) {
            const booksData = await booksResponse.json();
            if (booksData.success) {
                appData = appData || {};
                appData.books = booksData.books || [];
                appData.featuredBooks = (booksData.books || []).filter(book => book.featured);
                console.log('Books loaded from PHP API');
            }
        }
    } catch (error) {
        console.warn('Could not load books from PHP API:', error);
    }
    
    try {
        // Try to load events from PHP API
        const eventsResponse = await fetch('api/get_events.php');
        if (eventsResponse.ok) {
            const eventsData = await eventsResponse.json();
            if (eventsData.success) {
                appData = appData || {};
                appData.events = {
                    upcoming: eventsData.upcoming || [],
                    all: eventsData.all || [],
                    past: eventsData.past || []
                };
                console.log('Events loaded from PHP API');
            }
        }
    } catch (error) {
        console.warn('Could not load events from PHP API:', error);
    }
    
    // If API calls failed, load from local JSON
    if (!appData || (!appData.books && !appData.events)) {
        try {
            const response = await fetch('data.json');
            if (response.ok) {
                appData = await response.json();
                console.log('Data loaded from local JSON file');
            } else {
                throw new Error('Failed to load JSON');
            }
        } catch (error) {
            console.error('Failed to load data from all sources:', error);
            // Create empty data structure
            appData = {
                featuredBooks: [],
                books: [],
                events: { upcoming: [], all: [], past: [] },
                menu: { coffee: [], tea: [], pastries: [], specials: [] },
                users: []
            };
        }
    }
}

/**
 * Initialize all event listeners
 */
function initEventListeners() {
    // Mobile menu toggle
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => toggleMobileMenu());
    }
    
    // Navigation links
    document.querySelectorAll('.nav-link[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = link.dataset.page;
            switchPage(pageId);
        });
    });
    
    // Footer links
    document.querySelectorAll('footer a[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = link.dataset.page;
            switchPage(pageId);
        });
    });
    
    // Cart functionality
    if (cartToggle) {
        cartToggle.addEventListener('click', (e) => {
            e.preventDefault();
            toggleCart();
        });
    }
    
    if (closeCart) {
        closeCart.addEventListener('click', () => toggleCart(false));
    }
    
    // Close cart when clicking outside
    document.addEventListener('click', (e) => {
        if (isCartOpen && !cartSidebar.contains(e.target) && !cartToggle.contains(e.target)) {
            toggleCart(false);
        }
    });
    
    // Checkout button
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', handleCheckout);
    }
    
    // Newsletter form
    const newsletterForm = document.getElementById('newsletterForm');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', handleNewsletterSubmit);
    }
    
    // Books page event listeners
    const bookSearch = document.getElementById('bookSearch');
    const searchBtn = document.getElementById('searchBtn');
    const categoryFilter = document.getElementById('categoryFilter');
    const sortBy = document.getElementById('sortBy');
    
    if (bookSearch) {
        const debouncedSearch = debounce(handleBookSearch, 300);
        bookSearch.addEventListener('input', debouncedSearch);
    }
    
    if (searchBtn) {
        searchBtn.addEventListener('click', handleBookSearch);
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', handleCategoryFilter);
    }
    
    if (sortBy) {
        sortBy.addEventListener('change', handleSort);
    }
    
    // Events page
    initEventFilters();
    
    // Event registration modal
    const closeModal = document.getElementById('closeModal');
    const cancelRegistration = document.getElementById('cancelRegistration');
    const eventRegistrationForm = document.getElementById('eventRegistrationForm');
    
    if (closeModal) {
        closeModal.addEventListener('click', closeEventRegistrationModal);
    }
    
    if (cancelRegistration) {
        cancelRegistration.addEventListener('click', closeEventRegistrationModal);
    }
    
    if (eventRegistrationForm) {
        eventRegistrationForm.addEventListener('submit', handleEventRegistration);
    }
    
    // Contact form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactForm);
    }
    
    // Menu page
    if (currentPage === 'menu' || document.getElementById('menu-page')) {
        initMenuPage();
    }
    
    // Close mobile menu when clicking on links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                toggleMobileMenu(false);
            }
        });
    });
}

/**
 * Initialize the application
 */
async function init() {
    try {
        // Load data from APIs (PHP first, then JSON fallback)
        await loadDataFromAPIs();
        
        // Initialize event listeners
        initEventListeners();
        
        // Update cart count
        updateCartCount();
        
        // Load initial page content
        loadPageContent(currentPage);
        
        console.log('Sip & Flip Book Café initialized successfully!');
        console.log('Project by: Fayrouz Ahmed Nabil | ID: 320240164 | Section 7');
        
    } catch (error) {
        console.error('Error during initialization:', error);
        showNotification('Failed to initialize application. Please refresh the page.', 'error');
        
        // Fallback to empty data structure
        appData = {
            featuredBooks: [],
            books: [],
            events: { upcoming: [], all: [], past: [] },
            menu: { coffee: [], tea: [], pastries: [], specials: [] },
            users: []
        };
        
        // Initialize with empty data
        initEventListeners();
        updateCartCount();
        loadPageContent(currentPage);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', init);