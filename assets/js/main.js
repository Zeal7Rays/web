import {navigation} from './navigation.js?v=ad7a274a13889a34';
import {stickyHeader} from './accessibility.js?v=ad7a274a13889a34';
import {languageLinks} from './language.js?v=ad7a274a13889a34';

navigation();
stickyHeader();
languageLinks();
import './hero-slider.js?v=ad7a274a13889a34';
document.querySelectorAll('.quick').forEach(form=>form.hidden=false);
