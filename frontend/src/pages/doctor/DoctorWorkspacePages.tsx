import { getDoctorPatientProgress, currentDate, shiftDate, type ServerProgress } from '@/services/progressService';
import { SecureVideoPlayer } from '@/components/shared/SecureVideoPlayer';
import { removePendingExercise } from '@/services/removePendingExercise';
import { useEffect, useState, type ReactNode, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DoctorShell } from '@/components/layout/DoctorShell';
import { ExerciseCard } from '@/components/ui';
import { useDoctorStore } from '@/context/DoctorStoreContext';
import type { BodyCategory, ExerciseItem, ExerciseType, DifficultyLevel, ScheduledExerciseItem, TreatmentPlan, PatientRegistrationInput } from '@/types/doctor';

const categories: BodyCategory[] = ['Neck','Shoulder','Upper Back','Lower Back','Hip','Knee','Elbow','Wrist','Ankle','Full Body'];
const field = 'w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-light-on-surface';
const primary = 'inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-4 py-2 font-medium disabled:opacity-50';
const secondary = 'inline-flex items-center justify-center rounded border border-light-outline-variant px-4 py-2 text-light-primary hover:bg-light-surface-container-low';
const today = () => new Date().toLocaleDateString('en-CA');
const val = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const num = (f: FormData,k:string) => Number(f.get(k) ?? 0);
function Panel({title,children}:{title:string;children:ReactNode}) { return <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-5 space-y-4"><h2 className="font-headline text-headline-sm text-light-primary">{title}</h2>{children}</section>; }
function Page({title,subtitle,action,children}:{title:string;subtitle:string;action?:ReactNode;children:ReactNode}) { return <DoctorShell><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-display text-display-md-mobile lg:text-display-md text-light-primary">{title}</h1><p className="text-light-on-surface-variant mt-1">{subtitle}</p></div>{action}</header>{children}</DoctorShell>; }
function Field({label,name,initial='',type='text',required=false,options,min,max}:{label:string;name:string;initial?:string|number;type?:string;required?:boolean;options?:readonly string[];min?:number;max?:number}) {return <label className="block space-y-1"><span className="font-medium text-sm">{label}{required?' *':''}</span>{options?<select name={name} defaultValue={initial} required={required} className={field}>{options.map(o=><option key={o}>{o}</option>)}</select>:type==='textarea'?<textarea name={name} defaultValue={initial} required={required} className={field} rows={3}/>:<input name={name} defaultValue={initial} type={type} required={required} min={min} max={max} className={field}/>}</label>}
const Grid = ({children}:{children:ReactNode}) => <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>;
function Notice({children}:{children:ReactNode}) {return <p role="status" className="rounded bg-teal-soft text-on-teal-soft p-3 text-sm">{children}</p>}
export function PatientsDirectoryPage(){const {patients}=useDoctorStore();const [params]=useSearchParams();const [q,setQ]=useState(params.get('q')??'');useEffect(()=>setQ(params.get('q')??''),[params]);const [status,setStatus]=useState('All');const list=patients.filter(p=>(status==='All'||p.status===status)&&[p.fullName,p.id,p.mobile,p.treatmentCategory].join(' ').toLowerCase().includes(q.toLowerCase()));return <Page title="Patients Directory" subtitle="Manage your clinical caseload." action={<Link className={primary} to="/doctor/patients/new">+ Add New Patient</Link>}><Panel title={`Registered Patients (${list.length})`}><Grid><input className={field} value={q} onChange={e=>setQ(e.target.value)} placeholder="Search name, ID, mobile or category"/><select className={field} value={status} onChange={e=>setStatus(e.target.value)}>{['All','Active','Needs Attention','Draft'].map(s=><option key={s}>{s}</option>)}</select></Grid><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-light-surface-container-low"><tr>{['ID','Name','Age','Category','Status','Progress','Actions'].map(t=><th className="p-3" key={t}>{t}</th>)}</tr></thead><tbody>{list.map(p=><tr key={p.id} className="border-b border-light-outline-variant"><td className="p-3">{p.id}</td><td className="p-3 font-medium">{p.fullName}</td><td className="p-3">{p.age}</td><td className="p-3">{p.treatmentCategory}</td><td className="p-3">{p.status}</td><td className="p-3">{p.completionPercent}%</td><td className="p-3"><Link className={secondary} to={`/doctor/patients/${p.id}`}>View Profile</Link></td></tr>)}</tbody></table>{!list.length&&<p className="p-4">No matching patients.</p>}</div></Panel></Page>}
export function PatientRegistrationPage(){const {registerPatient,patients}=useDoctorStore();const nav=useNavigate();const [error,setError]=useState('');const [dob,setDob]=useState('');const age=dob?Math.max(0,Math.floor((Date.now()-new Date(dob).getTime())/31556952000)):0;async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const mobile=val(f,'mobile');if(!/^\d{10}$/.test(mobile)||patients.some(p=>p.mobile.replace(/\D/g,'').slice(-10)===mobile)){setError('Enter a unique 10-digit mobile number.');return;}if(!val(f,'fullName')||!val(f,'chiefComplaint')){setError('Name and chief complaint are required.');return;}const input:PatientRegistrationInput={fullName:val(f,'fullName'),gender:val(f,'gender'),dob,age,mobile,email:val(f,'email'),address:val(f,'address'),treatmentCategory:val(f,'category'),treatmentStartDate:val(f,'start'),chiefComplaint:val(f,'chiefComplaint'),medicalHistorySummary:val(f,'history'),existingConditions:val(f,'conditions'),previousSurgeries:val(f,'surgeries'),clinicalNotes:val(f,'notes')};try {const p=await registerPatient(input);nav(`/doctor/patients/${p.id}`)} catch(err){setError(err instanceof Error?err.message:"Registration failed.")}}return <Page title="Patient Registration" subtitle="Register a patient and generate login credentials."><form onSubmit={submit} className="space-y-5"><Panel title="1. Personal Information"><Grid><Field label="Full Name" name="fullName" required/><Field label="Gender" name="gender" options={['Female','Male','Other','Prefer not to say']} required/><label>Date of Birth *<input className={field} type="date" value={dob} onChange={e=>setDob(e.target.value)} max={today()} required/></label><label>Age (auto-calculated)<input className={field} value={age} readOnly/></label><Field label="Mobile Number" name="mobile" type="tel" required/><Field label="Email Address" name="email" type="email"/><Field label="Residential Address" name="address"/></Grid></Panel><Panel title="2. Medical Information"><Grid><Field label="Primary Treatment Category" name="category" options={categories} required/><Field label="Treatment Start Date" name="start" type="date" initial={today()} required/><Field label="Chief Complaint" name="chiefComplaint" type="textarea" required/><Field label="Medical History" name="history" type="textarea"/><Field label="Existing Medical Conditions" name="conditions"/><Field label="Previous Injuries or Surgeries" name="surgeries"/><Field label="Additional Doctor Notes" name="notes" type="textarea"/></Grid></Panel><Panel title="3. Patient Account Creation"><Notice>The server generates a patient ID and temporary password. Use fictional test data during local testing.</Notice><label className="flex gap-2"><input type="checkbox" required/> Confirm this is local testing data.</label></Panel>{error&&<p role="alert">{error}</p>}<div className="flex gap-2"><button className={primary}>Register Patient</button><Link to="/doctor/patients" className={secondary}>Cancel</Link></div></form></Page>}
function AssignedExerciseRemoval({patientId}:{patientId:string}) {
  const {treatmentPlans, completionRecords, removeAssignedExercise} = useDoctorStore();
  const [message,setMessage] = useState('');
  const date = new Date();
  const currentDate = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const plans = treatmentPlans.filter(p => p.patientId === patientId);
  const rows = plans.flatMap(plan => {
    const items = new Map(Object.values(plan.days).flatMap(day => day.exercises).map(item => [item.exerciseId,item] as const));
    return Array.from(items.values()).map(item => ({plan,item,dates:Object.keys(plan.days).sort().filter(day => removePendingExercise(plan,completionRecords,item.exerciseId,currentDate,day).removed > 0)})).filter(row => row.dates.length > 0);
  });
  return <Panel title="Remove Assigned Exercises">
    <p className="text-sm">Remove mistaken assignments from today or future dates. Past dates and any occurrence with a completed session are protected. Library videos and completion history are not deleted.</p>
    {!rows.length && <p>No removable pending exercises for this patient.</p>}
    {rows.map(({plan,item,dates}) => <div className="border border-light-outline-variant rounded p-3 space-y-2" key={`${plan.id}:${item.exerciseId}`}>
      <p className="font-semibold">{item.exerciseName}</p><p className="text-sm">{plan.name} · {dates.length} removable date(s)</p>
      <div className="flex flex-wrap gap-2">{dates.map(day => <button key={day} type="button" className={secondary} onClick={async ()=>{if(window.confirm(`Remove ${item.exerciseName} from ${day} in ${plan.name}?`)){try {const count=await removeAssignedExercise(plan.id,item.exerciseId,day);setMessage(count ? `Removed ${count} scheduled occurrence(s).` : 'Nothing removed.')}catch(err){setMessage(err instanceof Error?err.message:'Removal failed.')}}}}>Remove {day}</button>)}</div>
      <button type="button" className="rounded border border-red-500 text-red-700 px-4 py-2 font-medium hover:bg-red-50" onClick={async ()=>{if(window.confirm(`Remove all pending dates from today for ${item.exerciseName} in ${plan.name}?`)){try {const count=await removeAssignedExercise(plan.id,item.exerciseId);setMessage(count ? `Removed ${count} scheduled occurrence(s).` : 'Nothing removed.')}catch(err){setMessage(err instanceof Error?err.message:'Removal failed.')}}}}>Remove all pending dates</button>
    </div>)}
    {message && <Notice>{message}</Notice>}
  </Panel>;
}

export function PatientProfilePage(){const {patientId}=useParams();const {patients,updatePatientDetails,addMedicalNote,addPatientDocument,treatmentPlans,completionRecords}=useDoctorStore();const p=patients.find(x=>x.id===patientId);const [message,setMessage]=useState('');if(!p)return <Page title="Patient not found" subtitle="This record may have been reset."><Link to="/doctor/patients">Return to directory</Link></Page>;return <Page title={p.fullName} subtitle={`${p.id} · ${p.treatmentCategory} · ${p.status}`} action={<Link className={primary} to={`/doctor/treatment-planner?patientId=${p.id}`}>Edit Treatment Plan</Link>}><Grid><Panel title="Current Treatment Plan">{p.assignedPlanName||'Unassigned'}<p>Completion: {p.completionPercent}%</p></Panel><Panel title="Last Exercise Activity">{p.lastActivityLabel}<p>{p.lastActivityDetail}</p></Panel></Grid><Panel title="Personal & Medical Information"><form key={p.id} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);updatePatientDetails(p.id,{fullName:val(f,'name'),email:val(f,'email'),address:val(f,'address'),primaryDiagnosis:val(f,'diagnosis'),clinicalNotes:val(f,'notes'),medicalHistorySummary:val(f,'history')});setMessage('Patient details updated.')}} className="space-y-4"><Grid><Field label="Name" name="name" initial={p.fullName} required/><Field label="Email" name="email" initial={p.email} type="email"/><Field label="Address" name="address" initial={p.address}/><Field label="Primary Diagnosis" name="diagnosis" initial={p.primaryDiagnosis}/><Field label="Medical History" name="history" initial={p.medicalHistorySummary} type="textarea"/><Field label="Clinical Notes" name="notes" initial={p.clinicalNotes} type="textarea"/></Grid><button className={primary}>Save Changes</button></form>{message&&<Notice>{message}</Notice>}</Panel><Panel title="Chronological Timeline"><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);addMedicalNote(p.id,val(f,'title'),val(f,'note'));e.currentTarget.reset()}} className="space-y-3"><Field label="Title" name="title" required/><Field label="Medical Note" name="note" type="textarea" required/><button className={primary}>Add Note</button></form>{p.timeline.map(t=><div key={t.id} className="border-t pt-3"><b>{t.title}</b> · {t.date}<p>{t.summary}</p></div>)}</Panel><Panel title="Current Treatment Plans">{treatmentPlans.filter(t=>t.patientId===p.id).map(t=><p key={t.id}>{t.name} · {t.status} · {Object.keys(t.days).length} days</p>)}<Link className={secondary} to={`/doctor/exercise-assignment?patientId=${p.id}`}>Assign Exercises</Link></Panel><AssignedExerciseRemoval patientId={p.id}/><Panel title="Recent Exercise Activity">{completionRecords.filter(r=>r.patientId===p.id).slice(0,5).map(r=><p key={r.id}>{r.dateLabel} · {r.exerciseName} · {r.status}</p>)}<Link className={secondary} to={`/doctor/patient-progress?patientId=${p.id}`}>View Progress</Link></Panel><Panel title="Documents & Reports"><p className="text-sm">Demo stores filenames only; files are not uploaded.</p><input type="file" onChange={e=>{const f=e.target.files?.[0];if(f)addPatientDocument(p.id,f.name,`${Math.ceil(f.size/1024)} KB`)}}/>{p.documents.map(d=><p key={d.id}>{d.fileName} · {d.fileSize}</p>)}</Panel></Page>}
export function ExerciseLibraryPage(){const {exercises,deleteExercise,treatmentPlans,doctorToken}=useDoctorStore();const [q,setQ]=useState('');const [cat,setCat]=useState('All');const [preview,setPreview]=useState<ExerciseItem|null>(null);const [message,setMessage]=useState('');const nav=useNavigate();const list=exercises.filter(x=>(cat==='All'||x.category===cat)&&x.name.toLowerCase().includes(q.toLowerCase()));return <Page title="Exercise Library" subtitle="Manage exercise demonstrations and clinical instructions." action={<Link className={primary} to="/doctor/exercise-upload">+ Add New Exercise</Link>}><Panel title={`Exercises (${list.length})`}><Grid><input className={field} value={q} onChange={e=>setQ(e.target.value)} placeholder="Search exercises"/><select className={field} value={cat} onChange={e=>setCat(e.target.value)}>{['All',...categories].map(c=><option key={c}>{c}</option>)}</select></Grid>{message&&<Notice>{message}</Notice>}{!list.length?<div className="py-12 text-center"><h3 className="text-lg font-medium">No exercises found</h3><p className="my-3">Upload your first exercise or change the filters.</p><Link className={primary} to="/doctor/exercise-upload">Upload Exercise Video</Link></div>:<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{list.map(x=><ExerciseCard key={x.id} layout="library" title={x.name} category={x.category} difficulty={x.difficulty} exerciseType={x.exerciseType} setsReps={`${x.sets} x ${x.reps}`} duration={`${x.durationMinutes}m ${x.durationSeconds}s`} thumbnailUrl={x.thumbnailUrl} statusLabel={x.isDraft?'Draft':undefined} onPreview={()=>setPreview(x)} onEdit={()=>nav(`/doctor/exercise-upload?exerciseId=${x.id}`)} onAssign={()=>nav(`/doctor/exercise-assignment?exerciseId=${x.id}`)} onDelete={()=>{if(treatmentPlans.some(t=>Object.values(t.days).some(d=>d.exercises.some(y=>y.exerciseId===x.id)))){setMessage('Cannot delete an exercise assigned to a plan.');return;}if(window.confirm(`Delete ${x.name}?`)){deleteExercise(x.id);setMessage('Exercise deleted.')}}}/>)}</div>}</Panel>{preview&&<Panel title={preview.name}>{preview.videoUrl?<SecureVideoPlayer endpoint={preview.videoUrl} token={doctorToken} poster={preview.thumbnailUrl}/>:<p>No video selected.</p>}<p>{preview.description}</p><ol className="list-decimal pl-5">{preview.instructions.map((s,i)=><li key={i}>{s}</li>)}</ol><p>{preview.precautions}</p><button className={secondary} onClick={()=>setPreview(null)}>Close Preview</button></Panel>}</Page>}
export function ExerciseUploadPage(){const {exercises,addExercise}=useDoctorStore();const [params]=useSearchParams();const existing=exercises.find(x=>x.id===params.get('exerciseId'));const nav=useNavigate();const [video,setVideo]=useState(existing?.videoUrl??'');const [fileName,setFileName]=useState(existing?.videoFileName??'');const [thumb,setThumb]=useState(existing?.thumbnailUrl??'');const [error,setError]=useState('');const [name,setName]=useState(existing?.name??'');async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);if(!video||!name.trim()){setError('Exercise name and video are required.');return;}const item:Omit<ExerciseItem,'id'|'createdAt'>={name:name.trim(),category:val(f,'category') as BodyCategory,exerciseType:val(f,'type') as ExerciseType,difficulty:val(f,'difficulty') as DifficultyLevel,description:val(f,'description'),sets:num(f,'sets'),reps:num(f,'reps'),durationMinutes:num(f,'minutes'),durationSeconds:num(f,'seconds'),restSeconds:num(f,'rest'),instructions:val(f,'instructions').split('\n').filter(Boolean),precautions:val(f,'precautions'),therapistNotes:val(f,'notes'),videoUrl:video,videoFileName:fileName,thumbnailUrl:thumb||undefined,isDraft:false};try {if(existing){setError('Server-side exercise editing is not available yet.');return;}await addExercise(item);nav('/doctor/exercise-library')}catch(err){setError(err instanceof Error?err.message:'Upload failed.')}}return <Page title={existing?'Edit Exercise':'Add New Exercise'} subtitle="Upload a demonstration and configure exercise parameters."><form onSubmit={submit} className="grid grid-cols-1 xl:grid-cols-3 gap-5"><div className="xl:col-span-2 space-y-5"><Panel title="1. Exercise Details"><Grid><label>Exercise Name *<input className={field} value={name} onChange={e=>setName(e.target.value)} required/></label><Field label="Body Category" name="category" options={categories} initial={existing?.category}/><Field label="Exercise Type" name="type" options={['Stretching','Strengthening','Mobility','Balance']} initial={existing?.exerciseType}/><Field label="Difficulty Level" name="difficulty" options={['Beginner','Intermediate','Advanced']} initial={existing?.difficulty}/><Field label="Exercise Description" name="description" type="textarea" initial={existing?.description}/></Grid></Panel><Panel title="2. Video Upload & Thumbnail"><Notice>Videos are uploaded to the server. Thumbnails are generated automatically.</Notice><label className="block">Exercise video<input className={field} type="file" accept="video/*" onChange={e=>{const f=e.target.files?.[0];if(f){setVideo(URL.createObjectURL(f));setFileName(f.name)}}}/></label><p>{fileName}</p>{video&&<video className="w-full max-h-80 bg-black" src={video} controls/>}<label className="block">Custom thumbnail<input className={field} type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)setThumb(URL.createObjectURL(f))}}/></label></Panel><Panel title="3. Suggested Exercise Parameters"><Grid>{([['Sets','sets',existing?.sets??3],['Repetitions','reps',existing?.reps??10],['Duration (min)','minutes',existing?.durationMinutes??1],['Duration (sec)','seconds',existing?.durationSeconds??0],['Rest (sec)','rest',existing?.restSeconds??30]] as const).map(([label,k,v])=><Field key={k} label={label} name={k} type="number" initial={v} min={k==='sets'||k==='reps'?1:0} max={k==='seconds'?59:999} required/>)}</Grid></Panel><Panel title="4. Instructions & Precautions"><Field label="Step-by-Step Instructions (one per line)" name="instructions" type="textarea" initial={existing?.instructions.join('\n')}/><Field label="Safety Precautions" name="precautions" type="textarea" initial={existing?.precautions}/><Field label="Physiotherapist Notes" name="notes" type="textarea" initial={existing?.therapistNotes}/></Panel>{error&&<p role="alert">{error}</p>}<button className={primary}>Save Exercise</button> <Link className={secondary} to="/doctor/exercise-library">Cancel</Link></div><div><Panel title="Exercise Card Preview">{thumb&&<img src={thumb} alt="Thumbnail preview" className="w-full rounded"/>}<p className="font-medium">{name||'Exercise name'}</p><p>{fileName||'No video selected'}</p></Panel></div></form></Page>}
function SchedulePage({planner}:{planner:boolean}){const {patients,exercises,treatmentPlans,saveTreatmentPlan,assignExercisesToPatient}=useDoctorStore();const [params]=useSearchParams();const [patient,setPatient]=useState(params.get('patientId')??patients[0]?.id??'');const [selected,setSelected]=useState<string[]>(params.get('exerciseId')?[params.get('exerciseId')!]:[]);const [message,setMessage]=useState('');const [start,setStart]=useState(today());const [end,setEnd]=useState(today());const [days,setDays]=useState([0,1,2,3,4,5,6]);const [editId,setEditId]=useState('');const [revision,setRevision]=useState(0);const existing=treatmentPlans.find(t=>t.id===editId);const available=exercises.filter(x=>!x.isDraft);async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const dates:string[]=[];const cursor=new Date(start+'T00:00:00Z');const limit=new Date(end+'T00:00:00Z');if(!patient||!selected.length||!days.length||!Number.isFinite(+cursor)||!Number.isFinite(+limit)||limit<cursor||(+limit-+cursor)>366*86400000){setMessage('Choose a patient, exercises, weekdays and a valid date range of up to one year.');return;}while(cursor<=limit){if(days.includes(cursor.getUTCDay()))dates.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1)}if(!dates.length){setMessage('No selected weekdays occur in this date range.');return;}const items:ScheduledExerciseItem[]=available.filter(x=>selected.includes(x.id)).map(x=>({id:crypto.randomUUID(),exerciseId:x.id,exerciseName:x.name,category:x.category,thumbnailUrl:x.thumbnailUrl,sets:num(f,`sets-${x.id}`),reps:num(f,`reps-${x.id}`),durationMinutes:num(f,`duration-${x.id}`),restSeconds:num(f,`rest-${x.id}`),sessionsPerDay:num(f,`sessions-${x.id}`),doctorNotes:val(f,`notes-${x.id}`),status:'Pending Today'}));if(!items.length){setMessage('Select at least one available exercise.');return;}const name=val(f,'name')||'Custom Exercise Assignment';try {if(planner){const schedule:TreatmentPlan['days']={};dates.forEach(date=>{schedule[date]={date,label:date,isRestDay:false,exercises:items.map(x=>({...x,id:crypto.randomUUID()}))}});await saveTreatmentPlan({id:existing?.id??`TP-${crypto.randomUUID()}`,patientId:patient,name,category:items[0].category,cadence:val(f,'cadence') as TreatmentPlan['cadence'],startDate:start,endDate:end,durationLabel:`${dates.length} scheduled days`,objectives:val(f,'objectives'),instructions:val(f,'instructions'),status:val(f,'status') as TreatmentPlan['status'],days:schedule});}else await assignExercisesToPatient({patientId:patient,items,dates,mergeIntoExistingPlan:f.get('merge')==='on',planName:name});setMessage(`${planner?'Treatment plan saved':'Exercises assigned'} for ${dates.length} scheduled days.`)}catch(err){setMessage(err instanceof Error?err.message:"Saving failed.")}}return <Page title={planner?'Treatment Planner':'Assign Exercises'} subtitle="Create daily, weekly or monthly exercise schedules." action={<Link className={secondary} to={planner?'/doctor/exercise-assignment':'/doctor/treatment-planner'}>{planner?'Assign Exercises':'Treatment Planner'}</Link>}><form key={revision} onSubmit={submit} className="space-y-5"><Panel title="Patient Selection"><select className={field} value={patient} onChange={e=>{setPatient(e.target.value);setEditId('')}} required><option value="">Select patient</option>{patients.map(p=><option value={p.id} key={p.id}>{p.fullName} · {p.id}</option>)}</select></Panel><Panel title="Treatment Plan Details"><Grid><Field label="Treatment Plan Name" name="name" initial={existing?.name??''} required={planner}/><Field label="Schedule Type" name="cadence" options={['Daily','Weekly','Monthly']} initial={existing?.cadence??'Weekly'}/><label>Start Date<input className={field} type="date" value={start} onChange={e=>setStart(e.target.value)} required/></label><label>End Date<input className={field} type="date" value={end} onChange={e=>setEnd(e.target.value)} required/></label>{planner&&<><Field label="Treatment Objectives" name="objectives" type="textarea" initial={existing?.objectives}/><Field label="Additional Doctor Instructions" name="instructions" type="textarea" initial={existing?.instructions}/><Field label="Plan Status" name="status" options={['Active','Draft']} initial={existing?.status}/></>}</Grid><div className="flex flex-wrap gap-3">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=><label key={d} className="flex gap-1 items-center"><input type="checkbox" checked={days.includes(i)} onChange={e=>setDays(old=>e.target.checked?[...old,i]:old.filter(x=>x!==i))}/>{d}</label>)}</div></Panel><Panel title="Exercise Selection">{!available.length?<><p>Exercise library is empty. Upload a video before assigning it.</p><Link className={primary} to="/doctor/exercise-upload">Upload Exercise</Link></>:available.map(x=><label key={x.id} className="flex gap-2 items-center"><input type="checkbox" checked={selected.includes(x.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,x.id]:old.filter(id=>id!==x.id))}/>{x.name} · {x.category}</label>)}</Panel>{available.filter(x=>selected.includes(x.id)).map(x=>{const prior=existing&&Object.values(existing.days).flatMap(d=>d.exercises).find(y=>y.exerciseId===x.id);return <Panel key={x.id} title={`Configure: ${x.name}`}><Grid>{([['Sets','sets',prior?.sets??x.sets],['Repetitions','reps',prior?.reps??x.reps],['Duration (min)','duration',prior?.durationMinutes??(x.durationMinutes+x.durationSeconds/60)],['Rest (sec)','rest',prior?.restSeconds??x.restSeconds],['Sessions per day','sessions',prior?.sessionsPerDay??1]] as const).map(([l,k,v])=><label key={k}>{l}<input className={field} name={`${k}-${x.id}`} type="number" step={k==='duration'?'any':1} min={k==='rest'||k==='duration'?0:1} defaultValue={v} required/></label>)}<Field label="Doctor Instructions" name={`notes-${x.id}`} initial={prior?.doctorNotes} type="textarea"/></Grid></Panel>})}{!planner&&<label className="flex gap-2"><input name="merge" type="checkbox" defaultChecked/> Merge into existing treatment plan</label>}<button className={primary}>{planner?'Save Treatment Plan':'Assign Exercises'}</button>{message&&<Notice>{message}</Notice>}</form>{patient&&<AssignedExerciseRemoval key={patient} patientId={patient}/>}<Panel title="Existing Treatment Plans">{treatmentPlans.filter(t=>t.patientId===patient).map(t=><div key={t.id} className="border-b pb-3 flex flex-wrap gap-3 items-center justify-between"><div><b>{t.name}</b><p>{t.startDate} to {t.endDate} · {t.status} · {Object.keys(t.days).length} days</p></div>{planner&&<button className={secondary} onClick={()=>{setEditId(t.id);setStart(t.startDate);setEnd(t.endDate);setSelected([...new Set(Object.values(t.days).flatMap(d=>d.exercises.map(x=>x.exerciseId)))]);setDays([...new Set(Object.keys(t.days).map(d=>new Date(d+'T00:00:00Z').getUTCDay()))]);setRevision(x=>x+1);setMessage('Editing plan details only. Existing exercise assignments are preserved.');window.scrollTo(0,0)}}>Edit Plan</button>}</div>)}</Panel></Page>}
export function TreatmentPlannerPage(){return <SchedulePage planner/>}
export function ExerciseAssignmentPage(){return <SchedulePage planner={false}/>}
export function PatientProgressPage() {

  const { patients, doctorToken } = useDoctorStore();

  const [params] = useSearchParams();

  const [patient, setPatient] = useState(
    params.get('patientId') || patients[0]?.id || ''
  );

  const [from, setFrom] = useState(
    shiftDate(currentDate(), -6)
  );

  const [to, setTo] = useState(currentDate());

  const [progress, setProgress] =
    useState<ServerProgress | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {

    let active = true;

    setProgress(null);
    setError('');
    setLoading(false);

    if (!patient || !doctorToken) return;

    if (!from || !to || from > to) {
      setError('Select a valid date range.');
      return;
    }

    setLoading(true);

    getDoctorPatientProgress(
      patient, from, to, doctorToken
    )
      .then(result => {

        if (!active) return;

        setProgress(result);
        setLoading(false);

      })
      .catch(err => {

        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load patient progress.'
        );

        setLoading(false);

      });

    return () => {
      active = false;
    };

  }, [patient, from, to, doctorToken, refresh]);

  return (

    <Page
      title="Patient Progress"
      subtitle="Review actual patient exercise completion and treatment adherence."
      action={
        <button
          className={secondary}
          onClick={() => setRefresh(n => n + 1)}
          disabled={loading}
        >
          Refresh Progress
        </button>
      }
    >

      <Panel title="Patient and Date Selection">

        <label className="block space-y-2">

          <span>Select Patient</span>

          <select
            className={field}
            value={patient}
            onChange={e => setPatient(e.target.value)}
          >

            <option value="">Select patient</option>

            {patients.map(p => (
              <option key={p.id} value={p.id}>
                {p.fullName}
              </option>
            ))}

          </select>

        </label>

        <Grid>

          <label>
            From Date

            <input
              className={field}
              type="date"
              value={from}
              max={to}
              onChange={e => setFrom(e.target.value)}
            />

          </label>

          <label>
            To Date

            <input
              className={field}
              type="date"
              value={to}
              min={from}
              max={currentDate()}
              onChange={e => setTo(e.target.value)}
            />

          </label>

        </Grid>

        <div className="flex flex-wrap gap-2">

          {[
            ['Today', 0],
            ['Last 7 Days', 6],
            ['Last 30 Days', 29]
          ].map(([label, days]) => (

            <button
              key={label}
              className={secondary}
              onClick={() => {
                setFrom(
                  shiftDate(currentDate(), -Number(days))
                );
                setTo(currentDate());
              }}
            >
              {label}
            </button>

          ))}

        </div>

      </Panel>

      {loading && <Notice>Loading patient progress...</Notice>}

      {error && <p role="alert" className="text-red-600">{error}</p>}

      {!patient && <Notice>Select a patient to view progress.</Notice>}

      {progress && (

        <>

          <Panel title={progress.patient.fullName}>

            <p>Patient ID: {progress.patient.patientCode}</p>

            <p>
              Diagnosis: {progress.patient.diagnosis || 'Not specified'}
            </p>

          </Panel>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">

            {[
              ['Assigned Exercises', progress.summary.totalExercises],
              ['Completed', progress.summary.completedExercises],
              ['Pending', progress.summary.pendingExercises],
              ['Completion Rate', `${progress.summary.completionPercentage}%`]
            ].map(([label, value]) => (

              <div
                key={label}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-5"
              >

                <p className="text-sm">{label}</p>

                <p className="text-3xl font-bold text-light-primary mt-2">
                  {value}
                </p>

              </div>

            ))}

          </div>

          <Panel title="Treatment Completion">

            <div className="h-4 rounded-full overflow-hidden bg-light-surface-container-high">

              <div
                className="h-full rounded-full bg-light-secondary"
                style={{
                  width: `${Math.max(0, Math.min(
                    100,
                    progress.summary.completionPercentage
                  ))}%`
                }}
              />

            </div>

            <p>
              {progress.summary.completedExercises} of{' '}
              {progress.summary.totalExercises} exercises completed.
            </p>

          </Panel>

          <Panel title="Assigned Exercise Status">

            {!progress.exercises.length &&
              <p>No exercises assigned in this period.</p>
            }

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead>

                  <tr>

                    {[
                      'Date',
                      'Exercise',
                      'Sets',
                      'Reps',
                      'Sessions',
                      'Status'
                    ].map(h => (
                      <th key={h} className="p-3">{h}</th>
                    ))}

                  </tr>

                </thead>

                <tbody>

                  {progress.exercises.map(e => (

                    <tr
                      key={e.assignmentId}
                      className="border-t border-light-outline-variant"
                    >

                      <td className="p-3">{e.scheduledDate}</td>
                      <td className="p-3">{e.exerciseTitle}</td>
                      <td className="p-3">{e.sets}</td>
                      <td className="p-3">{e.reps ?? '-'}</td>

                      <td className="p-3">
                        {e.completedSessions}/{e.sessionsPerDay}
                      </td>

                      <td className="p-3 font-medium">

                        {e.isCompleted
                          ? 'Completed'
                          : 'Pending'}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </Panel>

          <Panel title="Exercise Completion History">

            {!progress.history.length &&
              <p>No completion history available.</p>
            }

            {progress.history.map(h => (

              <article
                key={h.progressId}
                className="rounded border border-light-outline-variant p-4 space-y-2"
              >

                <div className="flex flex-wrap justify-between gap-2">

                  <strong>{h.exerciseTitle}</strong>

                  <span>{h.status}</span>

                </div>

                <p>Date: {h.scheduledDate}</p>

                <Grid>

                  <p>Session: {h.sessionNumber}</p>

                  <p>Completed Sets: {h.completedSets}</p>

                  <p>Completed Reps: {h.completedReps}</p>

                  <p>Duration: {h.actualDurationSeconds} seconds</p>

                  <p>Pain Level: {h.painLevel ?? 'Not reported'}</p>

                  <p>Completed At: {
                    h.completedAt
                      ? new Date(h.completedAt).toLocaleString('en-IN')
                      : '-'
                  }</p>

                </Grid>

                <p>
                  Patient Feedback: {h.patientFeedback || 'No feedback'}
                </p>

              </article>

            ))}

          </Panel>

        </>

      )}

    </Page>

  );

}
export function NotificationsPage(){const {notifications,patients,markNotificationRead,markAllNotificationsRead,sendReminder,reminderLogs}=useDoctorStore();const [unread,setUnread]=useState(false);return <Page title="Notifications & Settings" subtitle="Clinical notifications and simulated patient reminders." action={<Link className={secondary} to="/doctor/settings">Doctor Settings</Link>}><Panel title="Clinical Notifications"><div className="flex gap-3"><button className={secondary} onClick={markAllNotificationsRead}>Mark All Read</button><label className="flex items-center gap-2"><input type="checkbox" checked={unread} onChange={e=>setUnread(e.target.checked)}/> Unread only</label></div>{notifications.filter(n=>!unread||n.unread).map(n=><div key={n.id} className="border-t pt-3 flex justify-between gap-3"><div><b>{n.label} · {n.patientName}</b><p>{n.message}</p><small>{n.timeLabel}</small></div>{n.unread&&<button className={secondary} onClick={()=>markNotificationRead(n.id)}>Mark Read</button>}</div>)}</Panel><Panel title="Patient Reminders"><Notice>Prototype only: no actual SMS, email or push message is sent.</Notice><form className="space-y-3" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);sendReminder(val(f,'patient'),val(f,'type'),val(f,'message'));e.currentTarget.reset()}}><label>Select Patient<select name="patient" className={field} required><option value="">Choose patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.fullName}</option>)}</select></label><Field label="Reminder Type" name="type" options={['Exercise Reminder','Missed Exercise','Treatment Update','Custom']}/><Field label="Custom Message" name="message" required type="textarea"/><button className={primary}>Simulate Reminder</button></form></Panel><Panel title="Reminder Delivery History">{reminderLogs.map(r=><div key={r.id} className="border-b pb-2"><b>{r.patientName} · {r.reminderType}</b><p>{r.message}</p><small>{r.sentAtLabel} · Simulated delivery</small></div>)}</Panel></Page>}
export function DoctorSettingsPage(){const {doctorProfile,preferences,updateDoctorProfile,updatePreferences,sessions,revokeOtherSessions}=useDoctorStore();const [message,setMessage]=useState('');const flags=['notifyExerciseCompleted','notifyMissedExercise','notifyPatientActivity','notifyPlanUpdates','notifyDailySummary'] as const;return <Page title="Doctor Settings" subtitle="Manage clinician profile and demo preferences."><Panel title="Doctor Profile Settings"><form className="space-y-4" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);updateDoctorProfile({name:val(f,'name'),email:val(f,'email'),mobile:val(f,'mobile'),qualification:val(f,'qualification'),specialization:val(f,'specialization'),clinicName:val(f,'clinic')});setMessage('Profile updated in memory.')}}><Grid><Field label="Full Name" name="name" initial={doctorProfile.name} required/><Field label="Email Address" name="email" type="email" initial={doctorProfile.email} required/><Field label="Mobile Number" name="mobile" initial={doctorProfile.mobile}/><Field label="Professional Qualification" name="qualification" initial={doctorProfile.qualification}/><Field label="Specialization" name="specialization" initial={doctorProfile.specialization}/><Field label="Clinic or Hospital Name" name="clinic" initial={doctorProfile.clinicName}/></Grid><button className={primary}>Save Profile</button></form></Panel><Panel title="Account & Security"><Notice>Real password changes, two-factor authentication and device revocation require backend authentication. These sessions are fictional.</Notice>{sessions.map(s=><p key={s.id}>{s.device} · {s.location} · {s.isCurrent?'Current session':s.lastActive}</p>)}<button className={secondary} onClick={revokeOtherSessions}>Remove Other Demo Sessions</button></Panel><Panel title="Notification Preferences & General Settings"><form className="space-y-3" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);updatePreferences({notifyExerciseCompleted:f.has(flags[0]),notifyMissedExercise:f.has(flags[1]),notifyPatientActivity:f.has(flags[2]),notifyPlanUpdates:f.has(flags[3]),notifyDailySummary:f.has(flags[4]),language:val(f,'language'),timeZone:val(f,'zone'),dateFormat:val(f,'format')});setMessage('Preferences saved in memory.')}}>{flags.map((k,i)=><label key={k} className="flex gap-2"><input type="checkbox" name={k} defaultChecked={preferences[k]}/>{['Exercise completion notifications','Missed exercise notifications','Patient activity notifications','Treatment plan updates','Daily summary notifications'][i]}</label>)}<Grid><Field label="Language Preference" name="language" initial={preferences.language}/><Field label="Time Zone" name="zone" initial={preferences.timeZone}/><Field label="Date Format" name="format" initial={preferences.dateFormat}/></Grid><button className={primary}>Save Preferences</button></form>{message&&<Notice>{message}</Notice>}</Panel></Page>}
