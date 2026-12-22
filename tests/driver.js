// Test-only steering controller. Targets the centreline using measured car state,
// sending only ordinary driver inputs. No positions, checkpoints or clocks are patched.
function drive(G,r,c,speed=171){
  if(c.finish||c.dnf)return 0;
  const t=G.tracks[r.settings.track];
  const i=G.nearest(t,c.x,c.y).i;
  const ahead=t.path[(i+11)%G.N];
  const desired=Math.atan2(ahead.y-c.y,ahead.x-c.x);
  const a=Math.atan2(Math.sin(desired-c.a),Math.cos(desired-c.a));
  const steer=a>.085?8:a<-.085?4:0;
  const v=Math.hypot(c.vx,c.vy);
  return (v<speed?1:0)|steer;
}
module.exports=drive;
