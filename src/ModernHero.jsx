import React, { memo, useId } from 'react';
import { heroView } from './actorFacing.js';
import './modern-hero.css';

// Each instance has its own paint servers so the two players can share a scene.
function Paint({ id }) {
  return <defs>
    <linearGradient id={id+'lens'} x2=".12" y2="1">
      <stop stopColor="#1281ae"/><stop offset=".42" stopColor="#13dae6"/>
      <stop offset="1" stopColor="#befff3"/>
    </linearGradient>
    <linearGradient id={id+'blue'} x2=".48" y2="1">
      <stop stopColor="#48b9fd"/><stop offset=".45" stopColor="#2d73e3"/>
      <stop offset="1" stopColor="#254397"/>
    </linearGradient>
    <linearGradient id={id+'foil'} x2=".3" y2="1">
      <stop stopColor="#063965"/><stop offset=".55" stopColor="#097eaa"/>
      <stop offset="1" stopColor="#161e54"/>
    </linearGradient>
    <radialGradient id={id+'aura'}>
      <stop stopColor="#aaffff" stopOpacity=".95"/><stop offset=".55" stopColor="#1ef5ff" stopOpacity=".5"/>
      <stop offset="1" stopColor="#00f9ff" stopOpacity="0"/>
    </radialGradient>
  </defs>;
}

function Headset({ x, y, narrow = false }) {
  return <g transform={`translate(${x} ${y}) scale(${narrow ? .65 : 1} 1)`}>
    <path fill="#172847" strokeWidth="3" d="M-9-15L2-18 10-14 14-6V7L7 16H-6L-14 9V-8Z"/>
    <path fill="#ffbd48" d="M-11-10L-6-15 2-17 8-14-1-13-8-8V4H-12Z"/>
    <path fill="#576891" d="M12-5V7L6 14H-5L-9 10H2L9 4V-6Z"/>
    <path fill="#14cfe9" d="M-8-8L-3-12H4L10-6V5L5 11H-4L-10 5V-4Z"/>
    <path fill="#09395e" d="M-6-6L-2-9H3L7-4V4L3 8H-3L-7 4Z"/>
    <path fill="#95fff5" d="M-5 0L2-7 0-2H5L-2 6 0 1Z"/>
    <path fill="#edfffb" d="M-6-9H0V-6H-6ZM-9-6H-6V-2H-9Z"/>
  </g>;
}

function Eye({ x, y, width = 1, reverse = false }) {
  return <g transform={`translate(${x} ${y}) scale(${reverse ? -width : width} 1)`}>
    <path fill="#fffcf1" d="M-10-6L10-3 8 5 4 8H-4L-9 4Z"/>
    <path fill="#0f2036" d="M-4-5H8V4L5 8H0L-4 5Z"/>
    <path fill="#178796" d="M-2 2L2 4 6 2V5L4 7H0L-2 5Z"/>
    <path fill="#78fff2" d="M1 5H5V7H1Z"/>
    <path fill="white" d="M-3-3H1V1H-3ZM4 1H6V3H4Z"/>
    <path fill="#0f2036" d="M-14-9L-7-8 10-5 12-2 7-3-7-5-10-2ZM-11-15L-4-15 11-9 10-7-5-12H-13Z"/>
  </g>;
}

function Face({ id, profile, diagonal }) {
  const shift = profile ? 21 : diagonal ? 10 : 0;
  return <>
    <path fill="#ffc498" strokeWidth="3.5" d={profile
      ? 'M78 41L122 38 134 60 134 70 141 76 135 80 132 92 119 100 93 96 75 80Z'
      : 'M49 51L74 33 120 36 134 55 131 80 124 92 104 102 90 102 68 93 54 82Z'}/>
    <path fill="#ed8b67" d={profile
      ? 'M88 51H132L133 56 100 63 105 83 119 98 91 93 78 80Z'
      : 'M57 53H126L122 59 85 63 73 71 75 82 88 95 103 101H90L65 89Z'}/>
    <path fill="#ffe0b3" d={profile
      ? 'M108 67L130 60 132 72 138 76 133 77 130 90 118 95 107 84Z'
      : 'M81 63L128 58 128 78 121 89 104 98 91 95 80 85Z'}/>
    <g transform={`translate(${shift} 0)`}>
      <Eye x={profile ? 98 : 78} y={70} width={profile ? .86 : 1}/>
      {!profile && <Eye x={111} y={70} width={diagonal ? .72 : 1} reverse/>}
      <path fill="#ce7853" d={profile ? 'M111 76L115 78 110 79Z' : 'M97 75L101 79 96 79Z'}/>
      <path fill="none" strokeWidth="2.2" strokeLinecap="round" d={profile ? 'M98 88L104 87 107 85' : 'M90 87L99 88 104 85'}/>
      <path fill="#ec8c6e" d={profile ? 'M87 81H95L93 83H85Z' : 'M68 80H78L75 83H65ZM113 80H119L117 82H111Z'}/>
    </g>
    {/* The visor sits above the eyes to keep the expression readable at field scale. */}
    <g transform={`translate(${profile ? 35 : shift} 0) scale(${profile ? .78 : diagonal ? .95 : 1} 1)`}>
      <path fill="#192f4d" strokeWidth="3.5" d="M48 39L76 35H122L135 40 133 51 125 58H108L98 52 91 58H67L59 53H48Z"/>
      <path fill={`url(#${id}lens)`} d="M62 41L73 38H119L132 42 130 50 124 55H109L98 49 89 55H69L63 50Z"/>
      <path fill="#ebffff" d="M65 41L77 39H123L128 41 83 42 72 53H68L78 42H65ZM86 43H91L81 53H76ZM117 43H123L112 53H108Z"/>
      <path fill="#2e638d" d="M52 42H62V51H52Z"/><path fill="#ffbb39" d="M54 44H59V49H54Z"/>
      <path fill="#107299" d="M95 43H101L98 47Z"/>
    </g>
  </>;
}

function Hair({ rear, diagonal, profile }) {
  return <g>
    <path fill="#101d35" strokeWidth="3.5" d="M44 74L31 78 38 62 27 63 36 47 26 40 42 39 31 22 51 25 48 13 64 19 78 5 85 13 112 4 108 14 127 11 123 20 143 24 132 31 146 41 131 41 136 54 115 38 119 46 103 37 109 49 82 36 70 42 61 60 58 79 50 89Z"/>
    <path fill="#233e68" d="M38 49L49 38 39 29 60 33 55 21 69 26 78 10 81 20 105 10 98 19 121 16 113 24 136 26 119 31 137 39 120 34 113 29 116 38 96 29 101 41 82 31 70 34 61 44 55 59 53 48 39 60 45 48Z"/>
    <path fill="#346398" d="M55 29L72 30 80 23 73 25 77 16 68 25 57 22ZM89 21L101 14 97 21 114 18 106 24 96 23 101 28 81 25 76 30Z"/>
    <path fill="#518fc2" d="M47 31L58 36 51 36ZM62 26H69V29H62ZM82 22L94 17 89 22ZM104 23H110V26H104ZM72 29H76V32H72Z"/>
    <path fill="#00cbeb" d="M36 42H45L41 45H34ZM115 25L123 26 119 29Z"/>
    {(rear || profile) && <path fill="#101d35" strokeWidth="3.5" d={profile
      ? 'M42 48L70 32 93 41 98 64 88 86 72 96 63 91 52 94 56 85 37 89 44 77 34 75Z'
      : 'M40 43L75 29 121 32 137 49 131 64 139 77 130 75 134 87 119 83 117 94 108 89 95 100 78 93 67 98 60 89 42 92 48 82 35 82Z'}/>}
    {rear && <>
      <path fill="#203458" d="M40 48L55 45 46 36 74 39 78 31 97 40 95 33 119 39 115 33 132 44 126 45 134 56 113 51 121 63 95 58 90 74 78 60 60 64 68 51 51 58 56 48Z"/>
      <path fill="#324f74" d="M48 43L61 46 75 39 71 45 90 43 78 49 85 57 61 50ZM98 43L116 46 113 41 125 47 116 52 101 51Z"/>
      <path fill="#192947" d="M47 65L64 67 54 79 80 69 78 85 94 77 102 62 113 70 117 66 124 81 109 76 97 93 83 87 64 90 66 82 49 86 53 76 38 78Z"/>
    </>}
    {profile && <path fill="#233e68" d="M39 45L63 36 87 38 82 53 65 52 54 64 64 64 52 76 40 77 50 63 42 64 52 51Z"/>}
    <path fill="none" stroke="#49769b" strokeWidth="3" d={rear && !diagonal ? 'M46 64L50 38 70 20 98 15 117 28 129 54'
      : rear ? 'M115 54L108 33 92 19 74 14' : profile ? 'M85 55L80 36 86 21 99 13' : 'M53 61L57 40 66 27 83 17 98 16'}/>
  </g>;
}

function Head({ id, view }) {
  const { profile, rear, diagonal } = view;
  return <g className="modern-head">
    {!profile && !rear && <Headset x={128} y={66} narrow/>}
    {rear && diagonal && <path fill="#f9ae78" strokeWidth="3" d="M108 45L134 48 139 73 121 93 109 87Z"/>}
    {!rear && <Face id={id} profile={profile} diagonal={diagonal}/>}
    <Hair {...view}/>
    {rear && !diagonal && <Headset x={130} y={65} narrow/>}
    {rear && diagonal && <path fill="#71fff6" strokeWidth="2.5" d="M126 45L140 46 141 57 127 59Z"/>}
    <Headset x={profile ? 84 : rear && diagonal ? 115 : diagonal ? 59 : 48} y={66} narrow={!diagonal && !profile}/>
  </g>;
}

function Leg({ far, profile, rear }) {
  const mirrored = !far && !profile;
  return <g className={'modern-leg ' + (far ? 'modern-leg-right' : 'modern-leg-left')}>
    <g transform={mirrored ? 'translate(176 0) scale(-1 1)' : !far ? 'matrix(1 0 -.26 1 7 0)' : undefined}>
      <path strokeWidth="4" fill="#1b2b47" d="M86 158L116 154 126 185 122 193 126 201 120 222 101 225 96 207 90 202 92 196 82 177Z"/>
      <path fill="#334972" d="M95 171L114 165 121 184 113 190 118 198 113 209 103 211 97 202 113 198 96 196 99 189Z"/>
      <path fill="#12233d" d="M104 177L123 174 128 179 126 194 107 196 103 189Z" strokeWidth="2.5"/>
      <path fill="#50648a" d="M105 178L123 175 125 181 118 185 106 184Z"/>
      <path fill="#ffba49" d="M117 179H121V185H117Z"/>
      <path fill="#466389" d="M108 189H118V192H108ZM103 206L113 203 119 207 113 207 107 211Z"/>
      <path fill="#080f27" d="M97 214L121 211 122 224 99 227Z" strokeWidth="2.5"/>
      <path fill="#43d5ee" d="M100 216L118 214 119 217 101 219Z"/>
      <g transform={rear ? 'translate(4 0)' : undefined}>
        <path fill="#f3fcff" d="M96 222L108 224 119 217 125 218 128 226 142 231 145 240 140 244H98L93 240Z" strokeWidth="4"/>
        <path fill="#326cd1" d="M97 226L107 228 119 221 124 221 116 229 128 231 118 235 106 232 101 237 96 235Z"/>
        <path fill="#ffa82f" d="M121 225L130 229 127 233 117 229Z"/>
        <path fill="#aac8e2" d="M132 230L140 233 142 237 125 236Z"/>
        <path fill="#162b4c" d="M95 235L106 237 116 235 123 237 142 237V240H121L116 238 107 240H95Z"/>
        {rear && <path fill="#243b67" d="M96 225H112V236H96Z" strokeWidth="2"/>}
        {rear && <path fill="#3cedeb" d="M99 228H109V232H99Z"/>}
      </g>
    </g>
  </g>;
}

function Emblem() {
  return <g>
    <path fill="#182e55" stroke="#d9faff" strokeWidth="2" d="M0-15L15 0 0 15-15 0Z"/>
    <path fill="#ffb53d" d="M-10-4L-4 0 0-7 4 0 10-4 7 5H-7Z"/>
    <path fill="#fff4ac" d="M-5 7H5L0 11Z"/>
  </g>;
}

function Jacket({ id, view }) {
  const { diagonal, profile, rear } = view;
  const shift = profile ? 21 : diagonal ? 9 : 0;
  return <>
    <path fill="#172843" d="M58 136H116L118 169 93 177H80L56 169Z" strokeWidth="4"/>
    <path fill="#334872" d="M70 153H112V164H70Z"/>
    <path fill="#ffbd4e" d="M87 154H102V163H87Z" strokeWidth="2"/>
    <path fill={`url(#${id}blue)`} d="M55 102L74 91 109 93 123 104 129 120 121 141 126 160 109 167 80 163 60 171 44 164 52 137 46 119Z" strokeWidth="4"/>
    <path fill="#244d9e" d="M57 111L77 120 62 139 79 145 58 147 56 162 76 161 60 168 47 163 55 139 51 121Z"/>
    <path fill="#e8fbff" d="M50 106L66 99 95 110 118 101 124 112 99 132 65 122 57 126Z"/>
    <path fill="#97c0e5" d="M56 111L69 115 94 126 117 111 120 115 98 135 65 124 55 127Z"/>
    <path fill="#17cbe5" d="M60 127L94 138 115 124 113 128 97 142Z"/>
    <path fill="#ed9136" strokeWidth="2.8" d="M47 154L61 158 87 153 114 156 123 151 126 161 110 167 81 162 59 171 44 165Z"/>
    <path fill="#ffc648" d="M48 156L59 160 80 156 71 161 57 165 46 161ZM108 159L122 155 122 159 108 163Z"/>
    {rear ? <g transform={`translate(${diagonal ? 77 : 88} 131) scale(1.14)`}><Emblem/></g>
      : <g transform={`translate(${shift} 0) scale(${profile ? .88 : diagonal ? .93 : 1} 1)`}>
        <path strokeWidth="2.5" fill="#162a47" d="M77 100H108L99 132 106 165 93 162 75 165 86 130Z"/>
        <path fill="#284566" d="M86 108L100 115 95 142 88 148 91 129Z"/>
        <path stroke="#0e2240" strokeWidth="2.5" fill="#f1fdff" d="M68 103L77 105 89 127 78 164 68 167 82 128ZM112 104L117 111 108 130 117 161 106 165 98 129Z"/>
        <path fill="#ffc152" d="M76 111L88 128 82 141 84 129ZM109 122L103 131 107 146 101 129Z"/>
        <path fill="#e3fbff" d="M93 122L98 128 94 134 90 128Z"/>
      </g>}
    {!rear && <g transform={`translate(${64+shift} 129) scale(.54)`}><Emblem/></g>}
    {!rear && <>
      <path fill="#1363b7" strokeWidth="2" d="M58 141L69 138 60 152 53 154Z"/>
      <path fill="#ffbe49" d="M57 143L65 141 58 148 53 149Z"/>
    </>}
    <path fill="#16529b" strokeWidth="3.5" d="M54 108L42 92 48 84 67 91 111 87 125 92 119 109 95 120 74 116Z"/>
    <path fill="#ffac36" d="M46 94L55 94 85 105 110 96 122 94 118 104 96 112 83 111 59 105Z"/>
    <path fill="#fff0b1" d="M47 95L65 99 75 105 56 100ZM96 105L120 96 118 100Z"/>
    <path fill="#34bded" d="M54 104L86 114 101 113 94 118 74 114Z"/>
  </>;
}

function Sleeve({ profile, rear, diagonal }) {
  const offset = profile ? 20 : rear && diagonal ? 3 : 0;
  return <g className="modern-free-arm">
    <g transform={`translate(${offset} 0)`}>
      <path fill="#e5f6ff" strokeWidth="4" d="M58 102L45 107 36 126 32 128 29 140 23 145 29 156 46 161 53 153 53 146 62 131 66 114Z"/>
      <path fill="#fff" d="M57 105L48 109 40 124 50 122 56 117 62 119Z"/>
      <path fill="#294fae" d="M43 113L58 108 54 115 47 119 61 122 55 131 37 128Z"/>
      <path fill="#06cce5" d="M42 116L53 111 49 116 41 120Z"/>
      <path fill="#9cc6ed" d="M59 115L64 115 59 131 50 146 37 139 45 139 37 132 48 136 54 131Z"/>
      <path fill="#ffbb43" d="M36 128L53 134 50 138 33 132Z"/>
      <path fill="#203857" strokeWidth="2.6" d="M29 141L52 148 46 160 24 153Z"/>
      <path fill="#4fe8f3" d="M32 145L45 149 42 152 29 148Z"/>
      <path fill="#20334e" strokeWidth="3.5" d="M26 153L45 157 48 166 44 174 39 173 35 179 24 176 19 168Z"/>
      <path fill="#4f6994" d="M26 156L36 158 29 161 23 168 22 165Z"/>
      <path fill="#f5ad78" d="M26 168L30 170 28 175 24 173ZM32 170L36 171 34 176 30 175ZM40 167L44 165 43 171 39 171Z"/>
    </g>
  </g>;
}

function Cards({ id }) {
  return <g className="modern-cards" transform="translate(155 132)">
    <circle className="modern-aura" r="40" fill={`url(#${id}aura)`}/>
    {[-32,-4,26].map((angle,index) => <g key={angle} transform={`rotate(${angle}) translate(${(index-1)*4} 0)`}>
      <rect x="-10" y="-32" width="22" height="34" rx="2.5" fill="#6dfff7" strokeWidth="2.6"/>
      <path fill={`url(#${id}foil)`} d="M-8-30H10V0H-8Z"/>
      <path stroke="#74fcff" strokeWidth="1.2" fill="none" d="M-5-26H7V-4H-5Z"/>
      <path fill="#00e6ff" stroke="#b5ffff" strokeWidth="1.4" d="M1-25L8-15 1-6-6-15Z"/>
      <path fill="#fff" d="M1-21L4-15 1-10-2-15Z"/>
      <path fill="#fff6c3" d="M-8-30H-5V-27H-8ZM7-30H10V-27H7Z"/>
    </g>)}
    <path fill="#efffff" stroke="#01bfe5" strokeWidth="1" d="M11-42L13-36 19-34 13-32 11-26 9-32 3-34 9-36ZM-29-26L-27-23-24-22-27-21-29-17-30-21-34-22-30-23Z"/>
  </g>;
}

function DeckArm({ id }) {
  return <g className="modern-card-arm">
    <path fill="#f6feff" strokeWidth="4" d="M114 104L127 104 134 112 139 129 145 127 155 142 147 152 138 156 126 153 118 140 114 125Z"/>
    <path fill="#255bb7" d="M121 109L129 109 135 121 123 117ZM123 139L128 141 134 135 140 139 138 152 127 150Z"/>
    <path fill="#8bb2d8" d="M120 119L137 126 133 129 125 127 131 135 126 140 118 130Z"/>
    <path fill="#ffaf38" d="M133 138L139 132 149 146 143 151Z"/>
    <path strokeWidth="2.5" fill="#1c3453" d="M135 133L144 124 160 138 151 149Z"/>
    <path fill="#43dcf2" d="M139 134L142 131 153 141 150 144Z"/>
    <Cards id={id}/>
    <path fill="#152944" strokeWidth="3.2" d="M143 130L143 119 148 116 153 124 165 122 170 128 168 136 157 143Z"/>
    <path fill="#ffbf8a" d="M144 122L147 118 152 124 147 127ZM154 126L164 123 166 126 155 130ZM157 131L168 128 167 132 158 135Z"/>
    <path fill="#486491" d="M145 130L150 127 157 137 154 139Z"/>
  </g>;
}

export const ModernHero = memo(function ModernHero({ facing = 0, moving = false }) {
  const id = useId();
  const view = heroView(facing);
  return <span className={`hero-view modern-hero${view.flip ? ' mirrored' : ''}${moving ? ' running' : ''}`}>
    <svg viewBox="0 0 194 252" aria-hidden="true" stroke="#101c32" strokeWidth="0" strokeLinejoin="round" className={view.profile ? 'profile' : view.diagonal ? 'diagonal' : 'straight'}>
      <Paint id={id}/>
      <Leg far {...view}/>
      <Leg {...view}/>
      <g className="modern-torso">
        <g className="modern-streamer">
          <path fill="#fa9b28" strokeWidth="3.5" d="M75 101L48 100 28 108 5 100 16 113 8 119 28 123 50 113 72 115Z"/>
          <path fill="#ffdd60" d="M11 104L30 111 45 105 57 106 28 117 20 114Z"/>
        </g>
        {(view.rear || view.profile) && <DeckArm id={id}/>}
        <Jacket id={id} view={view}/>
        <Sleeve {...view}/>
        <Head id={id} view={view}/>
        {!view.rear && !view.profile && <DeckArm id={id}/>}
      </g>
    </svg>
  </span>;
});
