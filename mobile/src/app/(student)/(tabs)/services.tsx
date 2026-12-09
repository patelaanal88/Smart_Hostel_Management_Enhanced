import { ServiceLink } from '../../../components/ServiceLink';
import { Header, ModeLabel, Page } from '../../../components/ui';
import { hostelServices } from '../../../services/catalog';

export default function ServicesScreen() {
  return (
    <Page>
      <ModeLabel />
      <Header title="Services" />
      {hostelServices.map((service) => <ServiceLink key={service.id} service={service} />)}
    </Page>
  );
}
