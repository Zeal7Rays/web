import {navigation} from './navigation.js?v=5d326e482c173b23';
import {stickyHeader} from './accessibility.js?v=5d326e482c173b23';
import {languageLinks} from './language.js?v=5d326e482c173b23';

navigation();
stickyHeader();
languageLinks();
import './hero-slider.js?v=5d326e482c173b23';
document.querySelectorAll('.quick').forEach(form=>form.hidden=false);
