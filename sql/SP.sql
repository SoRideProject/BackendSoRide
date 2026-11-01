DELIMITER $$

CREATE PROCEDURE sp_set_booking_status(
    IN p_booking_id INT,
    IN p_student_id BIGINT,
    IN p_status VARCHAR(20)
)
BEGIN
    DECLARE v_ride_id INT DEFAULT NULL;
    DECLARE v_driver_id BIGINT DEFAULT NULL;
    DECLARE v_owner_id BIGINT DEFAULT NULL;
    DECLARE v_driver_status VARCHAR(20) DEFAULT NULL;
    DECLARE v_passenger_id INT DEFAULT NULL;
    DECLARE v_passenger_status VARCHAR(20) DEFAULT NULL;
    DECLARE v_booking_status VARCHAR(20) DEFAULT NULL;
    DECLARE v_ride_status VARCHAR(20) DEFAULT NULL;
    DECLARE v_departure DATETIME;
    DECLARE v_available INT;

    -- Error rollback to node.js
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    IF p_booking_id IS NULL OR p_booking_id <= 0
       OR p_student_id IS NULL
       OR p_status IS NULL
       OR p_status NOT IN ('confirmed', 'rejected') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'INVALID_INPUT';
    END IF;

    SELECT ride_id INTO v_ride_id
    FROM Booking
    WHERE booking_id = p_booking_id;

    IF v_ride_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BOOKING_NOT_FOUND';
    END IF;

    -- keep ride data into v_
    SELECT driver_id, ride_status, departure_time, available_seats
    INTO v_driver_id, v_ride_status, v_departure, v_available
    FROM Ride
    WHERE ride_id = v_ride_id
    FOR UPDATE;

    SELECT student_id, driver_status INTO v_owner_id, v_driver_status
    FROM Driver
    WHERE driver_id = v_driver_id
    FOR UPDATE;

    IF v_owner_id IS NULL OR v_owner_id <> p_student_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BOOKING_NOT_FOUND';
    END IF;

    IF v_driver_status IS NULL OR v_driver_status <> 'approved' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'DRIVER_NOT_APPROVED';
    END IF;

    IF v_ride_status <> 'open' OR v_departure <= NOW() THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'RIDE_UNAVAILABLE';
    END IF;

    SELECT passenger_id, booking_status
    INTO v_passenger_id, v_booking_status
    FROM Booking
    WHERE booking_id = p_booking_id
      AND ride_id = v_ride_id
    FOR UPDATE;

    IF v_booking_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BOOKING_NOT_FOUND';
    END IF;

    IF v_booking_status <> 'pending' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BOOKING_NOT_PENDING';
    END IF;

    IF p_status = 'confirmed' THEN
        SELECT passenger_status INTO v_passenger_status
        FROM Passenger
        WHERE passenger_id = v_passenger_id
        FOR UPDATE;

        IF v_passenger_status IS NULL
           OR v_passenger_status <> 'active' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'PASSENGER_INACTIVE';
        END IF;

        IF v_available < 1 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'RIDE_UNAVAILABLE';
        END IF;
    END IF;
    
    UPDATE Booking
    SET booking_status = p_status
    WHERE booking_id = p_booking_id;

    COMMIT;
END$$

DELIMITER ;
