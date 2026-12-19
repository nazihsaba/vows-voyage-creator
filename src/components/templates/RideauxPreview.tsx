import { getPreviewDates } from "@/lib/previewDates";
import { RideauxTemplate } from "./RideauxTemplate";
import mainPhoto from "@/assets/preview-wedding-1.jpg";
import gallery1 from "@/assets/preview-wedding-3.jpg";
import gallery2 from "@/assets/preview-wedding-5.jpg";
import gallery3 from "@/assets/preview-wedding-8.jpg";
import gallery4 from "@/assets/preview-wedding-9.jpg";
import gallery5 from "@/assets/preview-wedding-10.jpg";
import gallery6 from "@/assets/preview-wedding-2.jpg";

// Sample data for the template preview. The date is a future date from getPreviewDates,
// and the times are placeholders. Real invitations use the date and times from the form.
const previewDates = getPreviewDates();

const sampleWedding = {
  id: "preview",
  groom_name: "Karim",
  bride_name: "Nour",
  groom_family: "Haddad",
  bride_family: "Khoury",
  wedding_date: previewDates.weddingDateString,
  main_picture_url: mainPhoto,
  main_picture_position_y: 35,
  main_description:
    "Request the pleasure of your company as they celebrate their marriage and begin this new chapter surrounded by the people they love most.",
  rsvp_deadline: previewDates.rsvpDeadlineString,
  wishes_enabled: true,
  template_type: "rideaux-silk",
};

const sampleLocations = [
  {
    type: "ceremony",
    location_name: "Saint Charbel Church",
    location_link: "https://maps.google.com/?q=Byblos",
    time: "16:30",
    display_order: 1,
  },
  {
    type: "welcome_drink",
    location_name: "Villa Blanche Terrace",
    time: "18:00",
    display_order: 2,
  },
  {
    type: "venue",
    location_name: "Villa Blanche",
    location_link: "https://maps.google.com/?q=Batroun",
    note: "Dinner by the sea, toasts and dancing until late.",
    time: "19:30",
    display_order: 3,
  },
];

const sampleGallery = [gallery1, gallery2, gallery3, gallery4, gallery5, gallery6].map((image_url, i) => ({
  id: `sample-${i + 1}`,
  image_url,
  image_order: i + 1,
  position_y: 45,
}));

const sampleGifts = [
  { id: "1", card_name: "OMT", card_number: "123 456 789" },
  { id: "2", card_name: "Whish", card_number: "987 654 321" },
];

const RideauxPreview = () => (
  <RideauxTemplate
    wedding={sampleWedding}
    locations={sampleLocations}
    gallery={sampleGallery}
    giftCards={sampleGifts}
    isPreview={false}
    invitees={[
      { id: "1", name: "Rami Saade" },
      { id: "2", name: "Lea Nassar" },
    ]}
  />
);

export default RideauxPreview;
