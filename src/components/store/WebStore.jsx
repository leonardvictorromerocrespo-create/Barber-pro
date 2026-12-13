import {useRef} from 'react';
import {DistrictPicker} from '../CatalogFilters';
import MeryoStore from './MeryoStore';
import './WebStore.css';

// Web entry to the existing marketplace; inventory and requests stay in MeryoStore.
export default function WebStore({district,onDistrict,...props}) {
 const picker=useRef(null);
 return <div className="meryo-web-store"><div ref={picker} className="meryo-web-store__district" data-meryo-mode="light"><DistrictPicker district={district} onDistrict={onDistrict} districtPrompt="Escoge tu distrito"/></div><MeryoStore {...props} district={district} onLocation={()=>{picker.current?.scrollIntoView({block:'start'});picker.current?.querySelector('button')?.click();}}/></div>;
}
