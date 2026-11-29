import React,{useState,useEffect} from 'react';
import {registerRootComponent} from 'expo';
import {Text} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider} from './theme';
import {AppAlertProvider} from './AppAlert';
import DriverWorkspace from './DriverWorkspace';
const origin='http://127.0.0.1:3166';
function QA(){const[session,setSession]=useState<any>(null);const[error,setError]=useState('');useEffect(()=>{fetch(origin+'/qa/session').then(r=>r.json()).then(s=>{const api=async(action:string,data?:any)=>{const r=await fetch(origin+'/api/'+action,{method:data===undefined?'GET':'POST',headers:{'content-type':'application/json','x-easygas-client':'native',authorization:'Bearer '+s.token},...(data===undefined?{}:{body:JSON.stringify(data)})});const result=await r.json();if(!r.ok)throw Error(result.error||'Request failed');return result;};setSession({...s,api});}).catch(e=>setError(e.message));},[]);return session?<DriverWorkspace {...session} origin={origin} logout={async()=>{}}/>:<Text>{error||'Starting disposable driver QA'}</Text>}
registerRootComponent(()=><SafeAreaProvider><ThemeProvider><QA/><AppAlertProvider/></ThemeProvider></SafeAreaProvider>);
