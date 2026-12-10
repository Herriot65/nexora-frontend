import {useContext} from 'react';
import {FieldReorderContext} from './fieldReorderContext';
export default function PropertyLabel({children}){const property=useContext(FieldReorderContext);return property?.displayLabel??children;}
