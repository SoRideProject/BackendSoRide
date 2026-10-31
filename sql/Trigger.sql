USE SoRide_carpool;

DELIMITER $$

CREATE TRIGGER trg_booking_update_seats
AFTER UPDATE ON Booking
FOR EACH ROW
BEGIN
    -- comfirmed -1 seat
    IF OLD.booking_status = 'pending'
       AND NEW.booking_status = 'confirmed' THEN

        UPDATE Ride
        SET available_seats = available_seats - 1
        WHERE ride_id = NEW.ride_id
          AND ride_status = 'open'
          AND departure_time > NOW()
          AND available_seats > 0;

        IF ROW_COUNT() <> 1 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'RIDE_UNAVAILABLE';
        END IF;

    -- cancelled return 1 seat
    ELSEIF OLD.booking_status = 'confirmed'
       AND NEW.booking_status = 'cancelled' THEN

        UPDATE Ride
        SET available_seats = available_seats + 1
        WHERE ride_id = NEW.ride_id
          AND available_seats < offered_seats;

        IF ROW_COUNT() <> 1 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'SEAT_COUNT_INCONSISTENT';
        END IF;
    END IF;
END$$

DELIMITER ;