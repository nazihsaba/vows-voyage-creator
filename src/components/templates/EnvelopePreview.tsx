import { getPreviewDates } from "@/lib/previewDates";
import { EnvelopeTemplate } from "./EnvelopeTemplate";
import mainPhoto from "@/assets/preview-wedding-3.jpg";
import gallery1 from "@/assets/preview-wedding-1.jpg";
import gallery2 from "@/assets/preview-wedding-5.jpg";
import gallery3 from "@/assets/preview-wedding-8.jpg";
import gallery4 from "@/assets/preview-wedding-9.jpg";

// Sample data for the template preview. The date is a future date from getPreviewDates,
// and the times are placeholders. Real invitations use the date and times from the form.
const previewDates = getPreviewDates();

const sampleWedding = {
  id: "preview",
  groom_name: "Elias",
  bride_name: "Maya",
  groom_family: "Nassar",
  bride_family: "Aoun",
  wedding_date: previewDates.weddingDateString,
  main_picture_url: mainPhoto,
  main_picture_position_y: 30,
  main_description:
    "Request the pleasure of your company as they celebrate their marriage and begin this new chapter surrounded by the people they love most.",
  rsvp_deadline: previewDates.rsvpDeadlineString,
  wishes_enabled: true,
  template_type: "envelope-ivory",
};

const sampleLocations = [
  {
    type: "ceremony",
    location_name: "Saint Elie Chapel",
    location_link: "https://maps.google.com/?q=Saint+Elie+Church+Beirut",
    time: "17:00",
    display_order: 1,
  },
  {
    type: "welcome_drink",
    location_name: "Villa Rosa Gardens",
    time: "18:30",
    display_order: 2,
  },
  {
    type: "venue",
    location_name: "Villa Rosa",
    location_link: "https://maps.google.com/?q=Beirut",
    note: "Dinner, toasts and dancing until late.",
    time: "20:00",
    display_order: 3,
  },
];

const sampleGallery = [gallery1, gallery2, gallery3, gallery4].map((image_url, i) => ({
  id: `sample-${i + 1}`,
  image_url,
  image_order: i + 1,
  position_y: 45,
}));

const sampleGifts = [
  { id: "1", card_name: "OMT", card_number: "123 456 789" },
  { id: "2", card_name: "Whish", card_number: "987 654 321" },
];

const EnvelopePreview = () => (
  <EnvelopeTemplate
    wedding={sampleWedding}
    locations={sampleLocations}
    gallery={sampleGallery}
    giftCards={sampleGifts}
    isPreview={false}
    invitees={[
      { id: "1", name: "Daniel Farah" },
      { id: "2", name: "Sara Mansour" },
    ]}
  />
);

export default EnvelopePreview;
