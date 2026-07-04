import cv2
import mediapipe as mp
import time

# Initialize MediaPipe Hand Detection
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,         # Detect one hand at a time
    min_detection_confidence=0.7, # 70% confidence threshold to avoid accidental triggers
    min_tracking_confidence=0.5
)
mp_draw = mp.solutions.drawing_utils

# Open the default webcam (0 is usually the built-in webcam)
cap = cv2.VideoCapture(0)

print("Program started. Show your hand to the camera to take a picture!")
print("Press 'q' on your keyboard to exit.")

while cap.isOpened():
    success, frame = cap.read()
    if not success:
        print("Error: Could not read from webcam.")
        break

    # Flip the frame horizontally for a natural mirror view
    frame = cv2.flip(frame, 1)
    
    # Convert BGR image to RGB for MediaPipe processing
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = hands.process(rgb_frame)

    # Check if any hands are detected
    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            # Draw the hand skeleton on the screen
            mp_draw.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)
            
        # Display an on-screen countdown or notification
        cv2.putText(frame, "HAND DETECTED! SMILE!", (10, 50), 
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2, cv2.LINE_AA)
        
        # Show the frame immediately before pausing for the snapshot
        cv2.imshow("Hand-Triggered Camera", frame)
        cv2.waitKey(1)

        # Generate a unique filename using the current timestamp
        timestamp = time.strftime("%Y%m%d-%H%M%S")
        filename = f"snapshot_{timestamp}.jpg"
        
        # Save the clean frame (or remove cv2.flip if you want un-mirrored photos)
        cv2.imwrite(filename, frame)
        print(f" Saved: {filename}")

        # Cooldown period (3 seconds) so it doesn't take 30 photos a second
        time.sleep(3) 

    # Display the live webcam feed
    cv2.imshow("Hand-Triggered Camera", frame)

    # Break the loop immediately if the 'q' key is pressed
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# Clean up resources
cap.release()
cv2.destroyAllWindows()
hands.close()
