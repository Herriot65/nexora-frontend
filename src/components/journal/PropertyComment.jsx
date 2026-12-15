import {useContext} from 'react';
import {FieldReorderContext} from './fieldReorderContext';
import FieldInfo from './FieldInfo';
export default function PropertyComment(){
 const property=useContext(FieldReorderContext);
 return property?.comment?<FieldInfo label={`${property.displayLabel??property.label} comment`}>{property.comment}</FieldInfo>:null;
}
