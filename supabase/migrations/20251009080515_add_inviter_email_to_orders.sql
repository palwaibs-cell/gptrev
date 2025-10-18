/*
  # Add Inviter Email Field to Orders

  1. Changes
    - Add `inviter_email` column to `orders` table
    - This field stores the email address that will be used to send the ChatGPT Plus invitation
    - Allows different email addresses to be used for sending invitations
  
  2. Notes
    - Field is nullable for backward compatibility with existing orders
    - New orders should require this field
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'inviter_email'
  ) THEN
    ALTER TABLE orders ADD COLUMN inviter_email text;
  END IF;
END $$;
