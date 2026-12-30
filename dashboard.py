"""Android dashboard source. Each call here emits one or more Dalvik instructions.
The register numbers in each method are local. See dex.py for the small assembler.
"""
from dex import Dex
d=Dex()
Home='Lpk/eagle/dashboard/Home;'
Client='Lpk/eagle/dashboard/Links;'
Activity='Landroid/app/Activity;'
Context='Landroid/content/Context;'
Bundle='Landroid/os/Bundle;'
Web='Landroid/webkit/WebView;'
WebClient='Landroid/webkit/WebViewClient;'
Settings='Landroid/webkit/WebSettings;'
Location='Landroid/location/Location;'
Manager='Landroid/location/LocationManager;'
Listener='Landroid/location/LocationListener;'
String='Ljava/lang/String;'
Text='Ljava/lang/CharSequence;'
Object='Ljava/lang/Object;'
Builder='Ljava/lang/StringBuilder;'
Intent='Landroid/content/Intent;'
Uri='Landroid/net/Uri;'
PM='Landroid/content/pm/PackageManager;'
Resolve='Landroid/content/pm/ResolveInfo;'
Info='Landroid/content/pm/ActivityInfo;'
List='Ljava/util/List;'
Dialog='Landroid/content/DialogInterface;'
Click='Landroid/content/DialogInterface$OnClickListener;'
Alert='Landroid/app/AlertDialog$Builder;'
Window='Landroid/view/Window;'
V,I,Z,F,J='V','I','Z','F','J'
fine='android.permission.ACCESS_FINE_LOCATION'
d.cls(Home,Activity,[Listener,Click])
d.cls(Client,WebClient)
web=d.field(Home,Web,'web')
gps=d.field(Home,Manager,'gps')
apps=d.field(Home,List,'installed')
owner=d.field(Client,Home,'owner')

for c,sup in [(Home,Activity),(Client,WebClient)]:
    b=d.code(c,'<init>',V)
    b.call('d',[15],sup,'<init>',V)
    b.ret()

b=d.code(Home,'onCreate',V,Bundle)
b.call('p',[14,15],Activity,'onCreate',V,Bundle)
b.call('v',[14],Activity,'getWindow',Window,out=0)
b.num(1,1152) # FULLSCREEN | KEEP_SCREEN_ON
b.call('v',[0,1],Window,'addFlags',V,I)
b.string(1,'location')
b.call('v',[14,1],Context,'getSystemService',Object,String,out=0)
b.cast(0,Manager)
b.put(0,14,gps)
b.new(0,Web)
b.call('d',[0,14],Web,'<init>',V,Context)
b.put(0,14,web)
b.call('v',[0],Web,'getSettings',Settings,out=1)
b.num(2,1)
for method in ('setJavaScriptEnabled','setDomStorageEnabled','setBlockNetworkLoads'):
    b.call('v',[1,2],Settings,method,V,Z)
b.num(2,0)
for method in ('setAllowFileAccess','setAllowContentAccess','setAllowUniversalAccessFromFileURLs'):
    b.call('v',[1,2],Settings,method,V,Z)
b.new(2,Client)
b.call('d',[2],Client,'<init>',V)
b.put(14,2,owner)
b.call('v',[0,2],Web,'setWebViewClient',V,WebClient)
b.call('v',[14,0],Activity,'setContentView',V,'Landroid/view/View;')
b.string(1,'file:///android_asset/index.html')
b.call('v',[0,1],Web,'loadUrl',V,String)
b.ret()

b=d.code(Home,'script',V,String)
b.get(0,14,web)
b.num(1,0)
b.call('v',[0,15,1],Web,'evaluateJavascript',V,String,'Landroid/webkit/ValueCallback;')
b.ret()

def signal(b,me,status):
    b.string(10,"window.signal && signal('"+status+"')")
    b.call('v',[me,10],Home,'script',V,String)

b=d.code(Home,'track',V)
b.label('begin')
b.string(1,fine)
b.call('v',[15,1],Context,'checkSelfPermission',I,String,out=2)
b.nz(2,'end')
b.get(0,15,gps)
b.zero(0,'missing')
b.string(1,'gps')
b.call('v',[0,1],Manager,'isProviderEnabled',Z,String,out=6)
b.zero(6,'missing')
signal(b,15,'Searching')
b.wide(2,750)
b.num(4,0)
b.op(0xf507) # move-object v5, v15
b.call('v',[0,1,2,3,4,5],Manager,'requestLocationUpdates',V,String,J,F,Listener)
b.label('end')
b.ret()
b.label('error')
b.op(0x000d)
b.label('missing')
signal(b,15,'GPS off')
b.ret()
b.catch('begin','end','error')

b=d.code(Home,'onResume',V)
b.call('p',[15],Activity,'onResume',V)
b.call('v',[15],Home,'track',V)
b.ret()

b=d.code(Home,'onPause',V)
b.call('p',[15],Activity,'onPause',V)
b.label('start')
b.get(0,15,gps)
b.zero(0,'stop')
b.call('v',[0,15],Manager,'removeUpdates',V,Listener)
b.label('stop')
b.ret()
b.label('error')
b.op(13)
b.ret()
b.catch('start','stop','error')

b=d.code(Home,'permission',V)
b.string(1,fine)
b.call('v',[15,1],Context,'checkSelfPermission',I,String,out=2)
b.zero(2,'granted')
b.num(2,2)
b.array(3,2,'['+String)
b.num(4,0)
b.op(0x014d,0x0403) # aput-object v1, v3, v4
b.string(1,'android.permission.ACCESS_COARSE_LOCATION')
b.num(4,1)
b.op(0x014d,0x0403)
b.call('v',[15,3,4],Activity,'requestPermissions',V,'['+String,I)
b.ret()
b.label('granted')
b.get(0,15,gps)
b.zero(0,'settings')
b.string(1,'gps')
b.call('v',[0,1],Manager,'isProviderEnabled',Z,String,out=2)
b.zero(2,'settings')
b.call('v',[15],Home,'track',V)
b.ret()
b.label('settings')
b.new(0,Intent)
b.string(1,'android.settings.LOCATION_SOURCE_SETTINGS')
b.call('d',[0,1],Intent,'<init>',V,String)
b.call('v',[15,0],Context,'startActivity',V,Intent)
b.ret()

b=d.code(Home,'onRequestPermissionsResult',V,I,'['+String,'[I')
b.string(1,fine)
b.call('v',[12,1],Context,'checkSelfPermission',I,String,out=2)
b.nz(2,'denied')
b.call('v',[12],Home,'track',V)
b.ret()
b.label('denied')
signal(b,12,'GPS denied')
b.ret()

b=d.code(Home,'onProviderDisabled',V,String)
signal(b,14,'GPS off')
b.ret()
b=d.code(Home,'onProviderEnabled',V,String)
signal(b,14,'Searching')
b.ret()
d.code(Home,'onStatusChanged',V,String,I,Bundle).ret()

# Send only numeric speed, horizontal accuracy, age and optional speed uncertainty.
# The WebView never sees coordinates.
b=d.code(Home,'onLocationChanged',V,Location)
for prop in ('hasSpeed','hasAccuracy'):
    b.call('v',[15],Location,prop,Z,out=0)
    b.zero(0,'bad')
b.new(0,Builder)
b.call('d',[0],Builder,'<init>',V)
def append(text):
    b.string(1,text)
    b.call('v',[0,1],Builder,'append',Builder,String)
append('window.sample && sample(')
for method in ('getSpeed','getAccuracy'):
    b.call('v',[15],Location,method,F,out=2)
    b.call('v',[0,2],Builder,'append',Builder,F)
    append(',')
b.call('s',[],'Landroid/os/SystemClock;','elapsedRealtimeNanos',J,out=2)
b.call('v',[15],Location,'getElapsedRealtimeNanos',J,out=4)
b.op(0x029c,0x0402) # sub-long v2, v2, v4
b.wide(4,1000)
for i in range(2):b.op(0x029e,0x0402) # div-long
b.call('v',[0,2,3],Builder,'append',Builder,J)
append(',')
b.num(2,0)
# The uncertainty API starts at Android 8.
b.op(0x0360,('fi',d.field('Landroid/os/Build$VERSION;',I,'SDK_INT')))
b.num(4,26)
b.branch(0x4334,'finish')
b.call('v',[15],Location,'hasSpeedAccuracy',Z,out=3)
b.zero(3,'finish')
b.call('v',[15],Location,'getSpeedAccuracyMetersPerSecond',F,out=2)
b.label('finish')
b.call('v',[0,2],Builder,'append',Builder,F)
append(')')
b.call('v',[0],Builder,'toString',String,out=1)
b.call('v',[14,1],Home,'script',V,String)
b.ret()
b.label('bad')
signal(b,14,'No speed')
b.ret()

# Native app drawer. Only launchable activities are requested.
b=d.code(Home,'drawer',V)
b.call('v',[15],Context,'getPackageManager',PM,out=0)
b.new(1,Intent)
b.string(2,'android.intent.action.MAIN')
b.call('d',[1,2],Intent,'<init>',V,String)
b.string(2,'android.intent.category.LAUNCHER')
b.call('v',[1,2],Intent,'addCategory',Intent,String)
b.num(2,0)
b.call('v',[0,1,2],PM,'queryIntentActivities',List,Intent,I,out=3)
b.put(3,15,apps)
b.call('i',[3],List,'size',I,out=4)
b.array(5,4,'['+Text)
b.label('loop')
b.branch(0x4235,'show') # if-ge v2, v4
b.call('i',[3,2],List,'get',Object,I,out=6)
b.cast(6,Resolve)
b.call('v',[6,0],Resolve,'loadLabel',Text,PM,out=7)
b.op(0x074d,0x0205)
b.op(0x02d8,0x0102)
b.jump('loop')
b.label('show')
b.new(6,Alert)
b.call('d',[6,15],Alert,'<init>',V,Context)
b.string(7,'Apps')
b.call('v',[6,7],Alert,'setTitle',Alert,Text)
b.call('v',[6,5,15],Alert,'setItems',Alert,'['+Text,Click)
b.call('v',[6],Alert,'show','Landroid/app/AlertDialog;')
b.ret()

b=d.code(Home,'onClick',V,Dialog,I)
b.label('begin')
b.get(0,13,apps)
b.call('i',[0,15],List,'get',Object,I,out=1)
b.cast(1,Resolve)
b.get(2,1,d.field(Resolve,Info,'activityInfo'))
component='Landroid/content/pm/ComponentInfo;'
b.get(3,2,d.field(component,String,'packageName'))
b.get(4,2,d.field(component,String,'name'))
b.new(5,Intent)
b.string(6,'android.intent.action.MAIN')
b.call('d',[5,6],Intent,'<init>',V,String)
b.string(6,'android.intent.category.LAUNCHER')
b.call('v',[5,6],Intent,'addCategory',Intent,String)
b.call('v',[5,3,4],Intent,'setClassName',Intent,String,String)
b.op(0x0715,0x1020) # NEW_TASK | RESET_TASK_IF_NEEDED
b.call('v',[5,7],Intent,'addFlags',Intent,I)
b.call('v',[13,5],Context,'startActivity',V,Intent)
b.label('end')
b.ret()
b.label('error')
b.op(13)
b.ret()
b.catch('begin','end','error')

# Block all WebView navigation, dispatch only the five explicit local commands.
b=d.code(Client,'shouldOverrideUrlLoading',Z,Web,String)
b.get(0,13,owner)
b.label('begin')
for action in ('gps','apps','maps','music','settings'):
    b.string(1,'eagle://'+action)
    b.call('v',[1,15],String,'equals',Z,Object,out=2)
    b.zero(2,'next'+action)
    if action in ('gps','apps'):
        b.call('v',[0],Home,'permission' if action=='gps' else 'drawer',V)
    else:
        if action=='music':
            b.string(2,'android.intent.action.MAIN')
            b.string(3,'android.intent.category.APP_MUSIC')
            b.call('s',[2,3],Intent,'makeMainSelectorActivity',Intent,String,String,out=1)
        elif action=='maps':
            b.call('v',[0],Context,'getPackageManager',PM,out=4)
            b.string(2,'com.google.android.apps.maps')
            b.call('v',[4,2],PM,'getLaunchIntentForPackage',Intent,String,out=1)
            b.nz(1,'launch')
            b.string(2,'android.intent.action.MAIN')
            b.string(3,'android.intent.category.APP_MAPS')
            b.call('s',[2,3],Intent,'makeMainSelectorActivity',Intent,String,String,out=1)
            b.label('launch')
        else:
            b.new(1,Intent)
            b.string(2,'android.settings.SETTINGS')
            b.call('d',[1,2],Intent,'<init>',V,String)
        b.call('v',[0,1],Context,'startActivity',V,Intent)
    b.jump('done')
    b.label('next'+action)
b.label('done')
b.num(0,1)
b.op(0x000f)
b.label('error')
b.op(0x010d)
b.get(0,13,owner)
b.label('fallback')
b.call('v',[0],Home,'drawer',V)
b.label('after')
b.jump('done')
b.label('ignored')
b.op(13)
b.jump('done')
b.catch('begin','done','error')
b.catch('fallback','after','ignored')
