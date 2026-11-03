CREATE DATABASE IF NOT EXISTS smurf_petshop;
USE smurf_petshop;

-- 1. Grant the specific CRUD permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON smurf_petshop.* TO 'root'@'localhost';

-- 2. Apply the changes immediately
FLUSH PRIVILEGES;

-- Drop tables if they exist
DROP TABLE IF EXISTS login_logs;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

-- Categories Table
CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    pet_type VARCHAR(50) -- Dog, Cat, Bird, Fish, Small Pet, Rabbit
);

-- Products Table
CREATE TABLE products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category_id INT,
    brand VARCHAR(100),
    rating DECIMAL(2, 1) DEFAULT 4.5,
    review_count INT DEFAULT 0,
    weight VARCHAR(50),
    price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    stock INT DEFAULT 0,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL
);

-- Product Images
CREATE TABLE product_images (
    image_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT,
    image_url TEXT NOT NULL,
    is_main BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- Admins Table
CREATE TABLE admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) DEFAULT 'Admin',
    last_name VARCHAR(50) DEFAULT 'User',
    address TEXT,
    age INT DEFAULT 30,
    email VARCHAR(100) DEFAULT 'admin@smurf.com',
    role VARCHAR(50) DEFAULT 'Super Admin'
);

-- Users Table
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Login Logs
CREATE TABLE login_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE
);

-- SEED DATA
-- Insert Categories — food TYPE × pet TYPE (so Category is orthogonal to Pet Type).
-- Names like "Dry Food", "Pellets", "Seed Mix", "Muesli", "Treats" can repeat across
-- pet types; the name is the food form factor, the pet_type narrows the species.
INSERT INTO categories (category_id, name, pet_type) VALUES
(1,  'Dry Food',  'Dog'),
(2,  'Dry Food',  'Cat'),
(3,  'Pellets',   'Fish'),
(4,  'Pellets',   'Bird'),
(5,  'Seed Mix',  'Bird'),
(6,  'Muesli',    'Bird'),
(7,  'Pellets',   'Rabbit'),
(8,  'Muesli',    'Rabbit'),
(9,  'Pellets',   'Small Pet'),
(10, 'Muesli',    'Small Pet'),
(11, 'Treats',    'Small Pet');

-- Insert Admins (10 records)
INSERT INTO admins (username, password, first_name, last_name, address, age, email, role) VALUES 
('admin', 'admin', 'Sirirampa', 'Luang', '123 Salaya', 22, 'sirirampa@smurf.com', 'Super Admin'),
('admin2', 'admin', 'Kwanklao', 'Rattana', '456 Salaya', 21, 'kwanklao@smurf.com', 'Editor'),
('admin3', 'admin', 'Chanachon', 'Ruan', '789 Salaya', 23, 'chanachon@smurf.com', 'Manager'),
('admin4', 'admin', 'Yanapat', 'Sitti', '101 Salaya', 20, 'yanapat@smurf.com', 'Viewer'),
('admin5', 'admin', 'Chanapron', 'Sum', '102 Salaya', 21, 'chanapron@smurf.com', 'Support'),
('admin6', 'admin', 'Somchai', 'Admin', 'BKK', 35, 'somchai@smurf.com', 'Moderator'),
('admin7', 'admin', 'Malee', 'Admin', 'BKK', 28, 'malee@smurf.com', 'Manager'),
('admin8', 'admin', 'John', 'Admin', 'USA', 40, 'john@smurf.com', 'Editor'),
('admin9', 'admin', 'Jane', 'Admin', 'UK', 32, 'jane@smurf.com', 'Viewer'),
('admin10', 'admin', 'Bob', 'Admin', 'Canada', 45, 'bob@smurf.com', 'Support');

-- Insert Products (30 records: 5 per pet type, distributed across food-type categories)
INSERT INTO products (name, description, category_id, brand, rating, weight, price, stock) VALUES
-- Dog — all Dry Food (category 1)
('Luv Care Adult Small Breed', 'Triple Omega formula for small-breed adult dogs.', 1, 'LUVCARE', 4.5, '1.5 Kg.', 420.00, 80),
('SmartHeart Gold Puppy Pro Growth', 'Premium puppy formula for healthy growth.', 1, 'SMARTHEART GOLD', 4.7, '3 Kg.', 690.00, 60),
('SmartHeart Gold Holistic Adult Small Breed', 'Holistic dry food for adult small breeds.', 1, 'SMARTHEART GOLD', 4.8, '2 Kg.', 760.00, 50),
('SmartHeart Plant-Based Protein', 'Plant-based protein dry food for adult dogs.', 1, 'SMARTHEART', 4.3, '1.5 Kg.', 380.00, 70),
('Apro I.Q. Formula', 'Brain-development formula for puppies and adults.', 1, 'APRO', 4.4, '3 Kg.', 540.00, 65),

-- Cat — all Dry Food (category 2)
('Zoi Cat Mix Flavor', 'Mixed-flavor everyday dry food for cats.', 2, 'ZOI', 4.2, '1 Kg.', 130.00, 120),
('Me-O Mackerel with Sardine', 'Mackerel & sardine recipe for adult cats.', 2, 'ME-O', 4.5, '400 g', 75.00, 200),
('Me-O Kitten Ocean Fish', 'Ocean fish recipe for kittens.', 2, 'ME-O', 4.6, '6.8 Kg.', 850.00, 40),
('Me-O Sterilized Cat', 'Specially formulated for spayed/neutered adult cats.', 2, 'ME-O', 4.5, '6.8 Kg.', 880.00, 40),
('Me-O Gold Adult Cat', 'Premium dry food for adult cats.', 2, 'ME-O GOLD', 4.7, '1.2 Kg.', 320.00, 90),

-- Fish — all Pellets (category 3)
('Lucky Fish Strong Fast Colorful', 'Daily diet for ornamental fish — Strong, Fast, Colorful.', 3, 'LUCKY FISH', 4.3, '100 g', 65.00, 150),
('Optimum Cichlid', 'Color-enhancing pellet for cichlids.', 3, 'OPTIMUM', 4.5, '100 g', 85.00, 130),
('Optimum Hi-Pro Super Color', 'High-protein color formula for tropical fish.', 3, 'OPTIMUM', 4.4, '100 g', 95.00, 130),
('Saiteki Whitening Formula', 'Whitening formula for koi and ornamental fish.', 3, 'SAITEKI', 4.5, '500 g', 220.00, 60),
('Saiteki Rapid Growth Formula', 'Rapid growth formula for koi and pond fish.', 3, 'SAITEKI', 4.6, '500 g', 240.00, 60),

-- Bird — Muesli (cat 6), Seed Mix (cat 5), Pellets (cat 4)
('SmartHeart Parrot & Conure Muesli', 'Muesli mix for parrots and conures.', 6, 'SMARTHEART', 4.4, '1 Kg.', 180.00, 70),
('SmartHeart Forpus, Cockatiel & Lovebird', 'Seed mix for small parrots and lovebirds.', 5, 'SMARTHEART', 4.5, '800 g', 160.00, 70),
('SmartHeart Parrot & Conure', 'Daily seed mix for parrots and conures.', 5, 'SMARTHEART', 4.3, '1 Kg.', 150.00, 70),
('SmartHeart Mynah & Starling', 'Soft pellet diet for mynahs and starlings.', 4, 'SMARTHEART', 4.4, '1 Kg.', 170.00, 60),
('SmartHeart Bulbul', 'Soft pellet diet for bulbuls.', 4, 'SMARTHEART', 4.3, '500 g', 110.00, 60),

-- Rabbit — Muesli (cat 8) and Pellets (cat 7)
('SmartHeart Gold Select Junior Muesli', 'Muesli mix for junior rabbits.', 8, 'SMARTHEART GOLD', 4.5, '500 g', 180.00, 80),
('SmartHeart Gold Select Junior', 'Pellet feed for junior rabbits.', 7, 'SMARTHEART GOLD', 4.5, '500 g', 170.00, 80),
('SmartHeart Gold Select Adult', 'Pellet feed for adult rabbits.', 7, 'SMARTHEART GOLD', 4.6, '500 g', 175.00, 80),
('SmartHeart Gold Select Adult Large', 'Pellet feed for adult rabbits — large pack.', 7, 'SMARTHEART GOLD', 4.6, '1.5 Kg.', 420.00, 50),
('SmartHeart Rabbit Veggies & Cereals', 'Veggies & cereals mix for rabbits.', 8, 'SMARTHEART', 4.4, '1 Kg.', 230.00, 60),

-- Small Pet / Hamster — Pellets (cat 9), Treats (cat 11), Muesli (cat 10)
('SmartHeart Hamster Food', 'Complete and balanced formula for hamsters.', 9, 'SMARTHEART', 4.4, '300 g', 95.00, 100),
('SmartHeart Hamster Treats', 'Crunchy treats for hamsters.', 11, 'SMARTHEART', 4.3, '100 g', 55.00, 120),
('SmartHeart Gold Select Hamster Muesli', 'Premium muesli mix for hamsters.', 10, 'SMARTHEART GOLD', 4.5, '500 g', 150.00, 70),
('SmartHeart Hamster Premium Mix', 'Premium grain mix for hamsters.', 10, 'SMARTHEART', 4.4, '500 g', 130.00, 80),
('SmartHeart Hamster Veggie Bites', 'Veggie-based crunchy treats for hamsters.', 11, 'SMARTHEART', 4.3, '200 g', 75.00, 100);

-- Insert Images (30 records — main image per product)
INSERT INTO product_images (product_id, image_url, is_main) VALUES
-- Dog
(1, 'images/dog/LuvCareSmallBreed.png', TRUE),
(2, 'images/dog/SmartHeartGoldPuppy.png', TRUE),
(3, 'images/dog/SmartHeartHolisticSmall.png', TRUE),
(4, 'images/dog/SmartHeartPlantProtein.png', TRUE),
(5, 'images/dog/AproIQFormula.png', TRUE),
-- Cat
(6, 'images/cat/ZoiCatMix.png', TRUE),
(7, 'images/cat/MeOMackerelSardine.png', TRUE),
(8, 'images/cat/MeOKittenOcean.jpg', TRUE),
(9, 'images/cat/MeOSterilized.png', TRUE),
(10, 'images/cat/MeOGold.png', TRUE),
-- Fish
(11, 'images/fish/LuckyFish.png', TRUE),
(12, 'images/fish/OptimumCichlid.png', TRUE),
(13, 'images/fish/OptimumHiPro.png', TRUE),
(14, 'images/fish/SaitekiWhitening.png', TRUE),
(15, 'images/fish/SaitekiRapidGrowth.png', TRUE),
-- Bird
(16, 'images/bird/SHParrotConureMuesli.png', TRUE),
(17, 'images/bird/SHForpus.png', TRUE),
(18, 'images/bird/SHParrotConure.png', TRUE),
(19, 'images/bird/SHMynah.png', TRUE),
(20, 'images/bird/SHBulbul.jpg', TRUE),
-- Rabbit
(21, 'images/rabbit/SHRabbitJuniorMuesli.png', TRUE),
(22, 'images/rabbit/SHRabbitJunior.png', TRUE),
(23, 'images/rabbit/SHRabbitAdult500g.png', TRUE),
(24, 'images/rabbit/SHRabbitAdult1500g.png', TRUE),
(25, 'images/rabbit/SHRabbitVeggies.png', TRUE),
-- Small Pet (hamster — 2 image reuses for variant rows)
(26, 'images/hamster/SHHamster300g.png', TRUE),
(27, 'images/hamster/SHHamsterTreats.png', TRUE),
(28, 'images/hamster/SHHamsterMuesli.png', TRUE),
(29, 'images/hamster/SHHamster300g.png', TRUE),
(30, 'images/hamster/SHHamsterTreats.png', TRUE);

-- Insert Users (10 records)
INSERT INTO users (username, email, password) VALUES
('user1', 'user1@test.com', 'pass123'),
('user2', 'user2@test.com', 'pass123'),
('user3', 'user3@test.com', 'pass123'),
('user4', 'user4@test.com', 'pass123'),
('user5', 'user5@test.com', 'pass123'),
('user6', 'user6@test.com', 'pass123'),
('user7', 'user7@test.com', 'pass123'),
('user8', 'user8@test.com', 'pass123'),
('user9', 'user9@test.com', 'pass123'),
('user10', 'user10@test.com', 'pass123');

-- Insert Login Logs (10 records)
INSERT INTO login_logs (admin_id, login_time) VALUES
(1, '2026-04-01 10:00:00'),
(1, '2026-04-02 11:30:00'),
(2, '2026-04-03 09:15:00'),
(3, '2026-04-04 14:20:00'),
(1, '2026-04-05 16:45:00'),
(4, '2026-04-06 08:00:00'),
(5, '2026-04-07 13:10:00'),
(1, '2026-04-08 19:05:00'),
(6, '2026-04-09 20:30:00'),
(2, '2026-04-10 12:00:00');
