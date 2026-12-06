-- Add placement targeting to owner-managed ads. Existing ads remain in the main banner.
ALTER TABLE ads ADD COLUMN placement TEXT NOT NULL DEFAULT 'home_banner'
  CHECK (placement IN ('home_banner','text_ticker','image_slider','video_slot','gif_slot','bottom_banner'));
