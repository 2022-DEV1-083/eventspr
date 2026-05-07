-- V1__Initial_Schema.sql consolidated

-- USERS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    avatar_url TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ROLES
CREATE TABLE user_roles (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    role VARCHAR(20) NOT NULL,
    PRIMARY KEY (user_id, role)
);

-- VENDOR PROFILES
CREATE TABLE vendor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    business_name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    location VARCHAR(255),
    base_price DECIMAL(10,2),
    price_range VARCHAR(10),
    rating DECIMAL(10,2) DEFAULT 0,
    review_count INT DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    commission_rate DECIMAL(10,2) DEFAULT 10.00,
    working_hour_start INT DEFAULT 9,
    working_hour_end INT DEFAULT 23,
    response_rate DECIMAL(5,2) DEFAULT 0.0,
    completion_rate DECIMAL(5,2) DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- VENDOR SERVICES
CREATE TABLE vendor_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    price_type VARCHAR(20) DEFAULT 'fixed',
    is_active BOOLEAN DEFAULT TRUE,
    contact VARCHAR(255),
    promo_label VARCHAR(100),
    discount_amount DECIMAL(10,2),
    discount_percentage DECIMAL(5,2),
    address TEXT
);

-- SERVICE COLLECTIONS
CREATE TABLE service_images (
    service_id UUID REFERENCES vendor_services(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL
);

CREATE TABLE service_videos (
    service_id UUID REFERENCES vendor_services(id) ON DELETE CASCADE,
    video_url TEXT NOT NULL
);

CREATE TABLE service_tags (
    service_id UUID REFERENCES vendor_services(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL
);

CREATE TABLE service_equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID REFERENCES vendor_services(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    quantity INT,
    extra_cost DECIMAL(10,2)
);

CREATE TABLE service_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID REFERENCES vendor_services(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    price_type VARCHAR(20) DEFAULT 'fixed',
    available BOOLEAN DEFAULT TRUE
);

-- VENDOR AVAILABILITY
CREATE TABLE vendor_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'available',
    reason VARCHAR(500),
    UNIQUE (vendor_id, date)
);

-- VENDOR BADGES
CREATE TABLE vendor_badges (
    vendor_id UUID NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
    badge VARCHAR(50) NOT NULL,
    PRIMARY KEY (vendor_id, badge)
);

-- EVENTS
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    event_date DATE,
    guest_count INT DEFAULT 50,
    budget DECIMAL(10,2),
    location VARCHAR(255),
    description TEXT,
    status VARCHAR(20) DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT NOW()
);

-- PACKAGES
CREATE TABLE packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    tier VARCHAR(20) NOT NULL,
    total_price DECIMAL(10,2),
    discount_percent DECIMAL(4,2) DEFAULT 0,
    final_price DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'proposed'
);

CREATE TABLE package_vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID REFERENCES packages(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES vendor_profiles(id),
    service_id UUID REFERENCES vendor_services(id),
    price DECIMAL(10,2),
    UNIQUE (package_id, vendor_id, service_id)
);

-- BOOKINGS
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES events(id),
    package_id UUID REFERENCES packages(id),
    client_id UUID REFERENCES users(id),
    vendor_id UUID REFERENCES vendor_profiles(id),
    booking_date DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_amount DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW()
);

-- PAYMENTS
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES bookings(id),
    amount DECIMAL(10,2) NOT NULL,
    commission_amount DECIMAL(10,2) DEFAULT 0,
    payment_method VARCHAR(30),
    status VARCHAR(20) DEFAULT 'pending',
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- REVIEWS
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES bookings(id),
    client_id UUID REFERENCES users(id),
    vendor_id UUID REFERENCES vendor_profiles(id),
    rating INT CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    is_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- NOTIFICATIONS
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255),
    message TEXT,
    type VARCHAR(30),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- PASSWORD RESET TOKENS
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token VARCHAR(255) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    expiry_date TIMESTAMP NOT NULL
);
