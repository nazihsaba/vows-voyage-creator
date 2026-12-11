import { getPreviewDates } from "@/lib/previewDates";
import { EnvelopeTemplate } from "./EnvelopeTemplate";

// Sample data for the template preview. The date is a future date from getPreviewDates,
// and the times are placeholders. Real invitations use the date and times from the form.
const previewDates = getPreviewDates();

const sampleWedding = {
  id: "preview",
  groom_name: "Ana",
  bride_name: "Luka",
  wedding_date: previewDates.weddingDateString,
};

const sampleLocations = [
  {
    type: "welcome_drink",
    location_name: "Villa San Giacomo Terrace",
    time: "15:30",
    display_order: 1,
  },
  {
    type: "ceremony",
    location_name: "Villa San Giacomo",
    location_link: "https://maps.google.com/?q=Villa+San+Giacomo+Positano",
    time: "16:30",
    display_order: 2,
  },
];

const EnvelopePreview = () => (
  <EnvelopeTemplate wedding={sampleWedding} locations={sampleLocations} isPreview />
);

export default EnvelopePreview;
