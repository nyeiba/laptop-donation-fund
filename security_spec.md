# Security Specification

This specification outlines the data invariants, validation payloads, and Firestore rules for the Laptop Donation Campaign applet.

## Data Invariants

1. **Campaign Status (`campaign/main`)**:
   - `totalCollected` must be a non-negative number.
   - `goal` must be exactly 50000.
   - `status` must be either "active" or "completed".

2. **Donation Records (`donations/{donationId}`)**:
   - `amount` must be a positive number (>= 1).
   - `donorName` must be a non-empty string of maximum length 100.
   - `message` must be a string.

3. **Comment Records (`comments/{commentId}`)**:
   - `name` must be a non-empty string.
   - `message` must be a non-empty string.
   - `likes` must be a non-negative integer.
   - Only the `likes` field can be updated by general visitors.

## The Dirty Dozen Payloads (Targeting Security & Integrity Violations)

1. **Payload 1 (Data Spoofing)**: Creating a donation with a negative amount.
2. **Payload 2 (Field Poisoning)**: Creating a donation with shadow fields (e.g. `isAdmin: true`).
3. **Payload 3 (Goal Manipulation)**: Changing the campaign goal from 50,000 to 1,000 to simulate fake completion.
4. **Payload 4 (Identity Theft)**: Writing a comment with `isDonor: true` without actually donating.
5. **Payload 5 (Comment Modification)**: Editing another person's comment text.
6. **Payload 6 (Invalid Status)**: Setting campaign status to "unsupported_value".
7. **Payload 7 (Invalid ID)**: Using an extremely long document ID (>100 characters) to bloat resource consumption.
8. **Payload 8 (Negative Likes)**: Setting likes count on a comment to a negative value.
9. **Payload 9 (Zero Donation)**: Creating a donation of 0 Rs.
10. **Payload 10 (Mass Mutation)**: Attempting to modify `laptopModel` or `thankYouNote` along with `totalCollected` as a regular visitor without the proper authorization (validated via PIN/owner key in app).
11. **Payload 11 (Empty Message)**: Creating a comment with an empty message body.
12. **Payload 12 (PII Exposure)**: Adding email/phone number to a public comment or donation.
