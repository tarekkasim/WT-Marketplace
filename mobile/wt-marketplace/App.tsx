import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const API = 'https://wt-marketplace-neon-test.onrender.com';
const categories = ['Transport','Flytthjälp','Montering','Trädgård','Städning','Övrigt'];
const cities = ['Uppsala','Stockholm','Västerås'];
const labels: Record<string,string> = {open:'Öppet',assigned:'Tilldelat',completed:'Slutfört',cancelled:'Avbrutet'};
type Task = {id:string;title:string;description:string;city:string;category:string;amount:number;status:string;selected?:boolean};
type Market = {open:Task[];own:Task[];applications:Task[]};
type Applicant = {id:string};
type Credentials = {email:string;password:string};
class HttpError extends Error { constructor(message:string, public status:number){super(message)} }
async function request<T>(path:string, body?:object, bearer?:string):Promise<T>{
  const headers:Record<string,string>={};
  if(body)headers['Content-Type']='application/json';
  if(bearer)headers.Authorization='Bearer '+bearer;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),180000);
  try{
    const response=await fetch(API+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:controller.signal});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new HttpError(result.error||result.message||'Test-API svarar inte',response.status);
    return result as T;
  }finally{clearTimeout(timeout)}
}
const empty:Market={open:[],own:[],applications:[]};
export default function App(){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[token,setToken]=useState(''),[identity,setIdentity]=useState('');
  const [market,setMarket]=useState<Market>(empty),[applicants,setApplicants]=useState<Record<string,Applicant[]>>({});
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[category,setCategory]=useState(categories[0]),[city,setCity]=useState(cities[0]),[amount,setAmount]=useState('');
  const [page,setPage]=useState<'open'|'own'|'applications'|'publish'>('open');
  const lock=React.useRef(false);
  function logout(){setToken('');setIdentity('');setPassword('');setMarket(empty);setApplicants({});setPage('open')}
  async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setMessage('');try{await fn()}catch(error){if(error instanceof HttpError&&error.status===401&&token){logout();setMessage('Sessionen har upphört. Logga in igen.')}else setMessage(error instanceof Error?error.message:'Något gick fel. Försök igen.')}finally{lock.current=false;setBusy(false)}}
  async function refresh(bearer=token){setMarket(await request<Market>('/wt-marketplace/market',undefined,bearer));setApplicants({})}
  async function authenticate(register:boolean){
    const values:Credentials={email:email.trim().toLowerCase(),password};
    if(!/^wt-test-[a-z0-9._-]+@example\.invalid$/.test(values.email)||values.password.length<12||values.password.length>128)throw new Error('Använd en godkänd testadress och 12–128 teckens lösenord.');
    if(register){const auth=await request<{token:string}>('/auth/customer/emailpass/register',values);await request('/wt-marketplace/register',{email:values.email},auth.token)}
    const auth=await request<{token:string}>('/auth/customer/emailpass',values);
    if(!auth.token)throw new Error('Inloggningen kräver verifiering.');
    await refresh(auth.token);setToken(auth.token);setIdentity(values.email);setPassword('');setMessage(register?'Testkonto skapat.':'Inloggad i testmiljön.');
  }
  async function action(body:object){await request('/wt-marketplace/market',body,token);await refresh();setMessage('Teståtgärden sparades.')}
  function button(label:string,fn:()=>void,secondary=false){return <Pressable accessibilityRole="button" disabled={busy} onPress={fn} style={[s.button,secondary&&s.secondary,busy&&s.disabled]}><Text style={[s.buttonText,secondary&&s.secondaryText]}>{label}</Text></Pressable>}
  function field(label:string,value:string,set:(v:string)=>void,options:{secureTextEntry?:boolean;multiline?:boolean;keyboardType?:'email-address'|'number-pad';maxLength?:number}={}){
    return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={set} editable={!busy} autoCapitalize="none" style={[s.input,options.multiline&&{minHeight:96,textAlignVertical:'top'}]} {...options}/></View>
  }
  function choices(label:string,values:string[],selected:string,set:(v:string)=>void){return <View style={s.field}><Text style={s.label}>{label}</Text><View style={s.row}>{values.map(v=><Pressable key={v} disabled={busy} accessibilityRole="button" accessibilityState={{selected:v===selected}} onPress={()=>set(v)} style={[s.chip,v===selected&&s.chipActive]}><Text style={v===selected?s.buttonText:s.secondaryText}>{v}</Text></Pressable>)}</View></View>}
  function card(t:Task){return <View key={t.id} style={s.card}><Text style={s.h2}>{t.title}</Text><Text style={s.body}>{t.description}</Text><Text style={s.meta}>{t.city} · {t.category} · {labels[t.status]||t.status}</Text><Text style={s.price}>{t.amount} kr</Text>
    {page==='open'&&!market.own.some(x=>x.id===t.id)&&!market.applications.some(x=>x.id===t.id)&&button('Ansök',()=>void run(()=>action({action:'apply',task_id:t.id})))}
    {page==='own'&&t.status==='open'&&<>{button('Visa ansökningar',()=>void run(async()=>{const result=await request<{applicants:Applicant[]}>('/wt-marketplace/market',{action:'applicants',task_id:t.id},token);setApplicants(previous=>({...previous,[t.id]:result.applicants}))}),true)}
      {applicants[t.id]&&<><Text style={s.meta}>{applicants[t.id].length} testansökningar</Text>{applicants[t.id].map((p,i)=><View key={p.id}>{button('Tilldela testansökan '+(i+1),()=>void run(()=>action({action:'assign',task_id:t.id,application_id:p.id})))}</View>)}</>}
      {button('Avbryt uppdrag',()=>void run(()=>action({action:'cancel',task_id:t.id})),true)}</>}
    {page==='own'&&t.status==='assigned'&&button('Markera slutfört',()=>void run(()=>action({action:'complete',task_id:t.id})))}
    {page==='applications'&&<Text style={s.meta}>{t.selected?'Vald till uppdraget':t.status==='open'?'Inväntar besked':'Ej tilldelad'}</Text>}
  </View>}
  return <View style={s.screen}><StatusBar style="light"/><View style={s.header}><Text style={s.brand}>WorkTasker</Text><Text style={s.headerText}>Testmiljö</Text></View><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Text style={s.h1}>{token?'Mina uppdrag':'Logga in'}</Text><Text style={s.notice}>Endast godkända påhittade testkonton. Inga riktiga uppdrag eller betalningar.</Text>
    {!token?<View style={s.card}>{field('Testadress',email,setEmail,{keyboardType:'email-address',maxLength:128})}{field('Testlösenord',password,setPassword,{secureTextEntry:true,maxLength:128})}{button('Logga in',()=>void run(()=>authenticate(false)))}{button('Skapa testkonto',()=>void run(()=>authenticate(true)),true)}</View>:<>
      <Text style={s.meta}>{identity}</Text><View style={s.row}>{button('Uppdatera',()=>void run(()=>refresh()),true)}{button('Logga ut',()=>{logout();setMessage('Utloggad')},true)}</View>
      <View style={s.row}>{([['open','Lediga'],['own','Mina'],['applications','Ansökningar'],['publish','Publicera']] as const).map(([v,label])=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:page===v}} disabled={busy} onPress={()=>setPage(v)} style={[s.chip,page===v&&s.chipActive]}><Text style={page===v?s.buttonText:s.secondaryText}>{label}</Text></Pressable>)}</View>
      {page==='publish'?<View style={s.card}><Text style={s.h2}>Publicera testuppdrag</Text>{field('Rubrik',title,setTitle,{maxLength:70})}{field('Beskrivning',description,setDescription,{multiline:true,maxLength:400})}{choices('Kategori',categories,category,setCategory)}{choices('Ort',cities,city,setCity)}{field('Testersättning i kronor',amount,setAmount,{keyboardType:'number-pad',maxLength:5})}{button('Publicera',()=>void run(async()=>{if(title.trim().length<5||description.trim().length<10||!/^\d+$/.test(amount)||Number(amount)<100||Number(amount)>20000)throw new Error('Kontrollera rubrik, beskrivning och ersättning (100–20 000 kr).');await action({action:'publish',title,description,category,city,amount:Number(amount)});setTitle('');setDescription('');setAmount('');setPage('own')}))}</View>:market[page].length?market[page].map(card):<Text style={s.meta}>Inga uppdrag ännu.</Text>}
    </>}
    {busy&&<ActivityIndicator color="#145a92" size="large"/>}{!!message&&<Text accessibilityLiveRegion="polite" style={s.message}>{message}</Text>}
  </ScrollView></View>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#f4f7fb'},header:{paddingTop:58,paddingBottom:16,paddingHorizontal:22,backgroundColor:'#123d68',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},brand:{color:'#fff',fontSize:24,fontWeight:'800'},headerText:{color:'#fff',fontSize:13},content:{padding:18,paddingBottom:90,gap:12},h1:{fontSize:30,fontWeight:'800',color:'#10243a'},h2:{fontSize:20,fontWeight:'700',color:'#10243a'},body:{fontSize:16,color:'#10243a'},meta:{fontSize:14,color:'#53687d'},price:{fontSize:22,fontWeight:'700',color:'#123d68'},notice:{padding:12,borderRadius:8,backgroundColor:'#fff3cd',color:'#654d00'},card:{padding:16,borderRadius:14,backgroundColor:'#fff',borderColor:'#dfe7ef',borderWidth:1,gap:10},field:{gap:6},label:{fontSize:15,fontWeight:'600',color:'#10243a'},input:{padding:12,borderWidth:1,borderColor:'#aebdca',borderRadius:8,color:'#10243a',fontSize:16},button:{padding:12,borderRadius:8,backgroundColor:'#145a92',alignItems:'center'},buttonText:{color:'#fff',fontWeight:'700',fontSize:15},secondary:{backgroundColor:'#e8eff5'},secondaryText:{color:'#123d68',fontWeight:'600'},row:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{paddingHorizontal:12,paddingVertical:10,borderRadius:20,backgroundColor:'#e8eff5'},chipActive:{backgroundColor:'#145a92'},disabled:{opacity:.5},message:{padding:12,color:'#fff',backgroundColor:'#123d68',borderRadius:8}});
