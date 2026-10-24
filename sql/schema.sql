CREATE DATABASE IF NOT EXISTS siit_carpool CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE siit_carpool;
-- Import into an empty database.
CREATE TABLE Student (
 student_id VARCHAR(10) PRIMARY KEY,
 google_id VARCHAR(255) NOT NULL UNIQUE,
 email VARCHAR(255) NOT NULL UNIQUE,
 first_name VARCHAR(100) NOT NULL DEFAULT '',
 last_name VARCHAR(100) NOT NULL DEFAULT '',
 picture_url TEXT,
 phone VARCHAR(20),
 status ENUM('active','suspended') NOT NULL DEFAULT 'active',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE Passenger (
 passenger_id INT AUTO_INCREMENT PRIMARY KEY,
 student_id VARCHAR(10) NOT NULL UNIQUE,
 passenger_status ENUM('active','restricted') NOT NULL DEFAULT 'active',
 FOREIGN KEY (student_id) REFERENCES Student(student_id)
) ENGINE=InnoDB;
CREATE TABLE Driver (
 driver_id INT AUTO_INCREMENT PRIMARY KEY,
 student_id VARCHAR(10) NOT NULL UNIQUE,
 license_no VARCHAR(50) NOT NULL,
 driver_status ENUM('pending','approved','suspended') NOT NULL DEFAULT 'pending',
 payment_qr_url VARCHAR(500),
 FOREIGN KEY (student_id) REFERENCES Student(student_id)
) ENGINE=InnoDB;
CREATE TABLE Vehicle (
 vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
 driver_id INT NOT NULL,
 plate_number VARCHAR(20) NOT NULL UNIQUE,
 model VARCHAR(100) NOT NULL,
 seat_capacity INT NOT NULL,
 CONSTRAINT chk_vehicle_seats CHECK (seat_capacity BETWEEN 1 AND 20),
 FOREIGN KEY (driver_id) REFERENCES Driver(driver_id)
) ENGINE=InnoDB;
CREATE TABLE Ride (
 ride_id INT AUTO_INCREMENT PRIMARY KEY,
 driver_id INT NOT NULL,
 vehicle_id INT NOT NULL,
 origin VARCHAR(150) NOT NULL,
 destination VARCHAR(150) NOT NULL,
 departure_time DATETIME NOT NULL,
 offered_seats INT NOT NULL,
 available_seats INT NOT NULL,
 price_per_seat DECIMAL(8,2) NOT NULL,
 ride_status ENUM('open','cancelled','completed') NOT NULL DEFAULT 'open',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT chk_ride_seats CHECK (offered_seats > 0 AND available_seats >= 0 AND available_seats <= offered_seats),
 CONSTRAINT chk_ride_price CHECK (price_per_seat >= 0),
 FOREIGN KEY (driver_id) REFERENCES Driver(driver_id),
 FOREIGN KEY (vehicle_id) REFERENCES Vehicle(vehicle_id),
 INDEX idx_ride_departure (ride_status, departure_time)
) ENGINE=InnoDB;
CREATE TABLE Booking (
 booking_id INT AUTO_INCREMENT PRIMARY KEY,
 passenger_id INT NOT NULL,
 ride_id INT NOT NULL,
 booking_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 number_of_seats INT NOT NULL,
 booking_status ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
 CONSTRAINT chk_booking_seats CHECK (number_of_seats > 0),
 FOREIGN KEY (passenger_id) REFERENCES Passenger(passenger_id),
 FOREIGN KEY (ride_id) REFERENCES Ride(ride_id),
 INDEX idx_booking_ride (ride_id),
 INDEX idx_booking_passenger (passenger_id)
) ENGINE=InnoDB;
CREATE TABLE Payment (
 payment_id INT AUTO_INCREMENT PRIMARY KEY,
 booking_id INT NOT NULL UNIQUE,
 amount DECIMAL(10,2) NOT NULL,
 payment_status ENUM('pending','paid') NOT NULL DEFAULT 'pending',
 payment_time DATETIME,
 CONSTRAINT chk_payment_amount CHECK (amount >= 0),
 FOREIGN KEY (booking_id) REFERENCES Booking(booking_id)
) ENGINE=InnoDB;
