"use strict";
// Static reference list: filter locally without saving or transferring any data.
const $=id=>document.getElementById(id);
const norm=value=>String(value).toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const groups=Array.from(document.querySelectorAll('#sourceList .venue-group'));
const entries=groups.map(group=>{
 const title=group.querySelector('h3'),count=document.createElement('span');
 count.className='gift-group-count';title.append(count);
 return {group,area:group.dataset.area,count,rows:Array.from(group.querySelectorAll('li'))};
});
for(const {area} of entries)$('area').append(new Option(area,area));
function render(){
 const q=norm($('search').value), area=$('area').value;
 let total=0;
 for(const entry of entries){
  let count=0;
  for(const row of entry.rows){
   const visible=(!area||entry.area===area)&&(!q||norm(row.textContent+' '+entry.area).includes(q));
   row.hidden=!visible;if(visible)count++;
  }
  entry.group.hidden=count===0;
  entry.count.textContent=String(count);total+=count;
 }
 $('matchCount').textContent='Площадок: '+total;
 $('venueEmpty').hidden=total!==0;
}
$('filters').hidden=false;
for(const id of ['search','area'])$(id).addEventListener('input',render);
render();
