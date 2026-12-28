
async function searchStudents(q){
  msg("searchMsg","Searching...");

  const query = q.trim();
  const idQuery = query.toUpperCase();

  function displayResults(data, offline=false){
    if(!data.length){
      $("searchResults").innerHTML="";
      msg("searchMsg","No matching student found.");
      return;
    }

    $("searchResults").innerHTML=data.map(s=>`
      <div class="student" data-id="${esc(s.student_id)}">
        <strong>${esc(s.student_name)}</strong>
        <span class="muted">
          ID: ${esc(s.student_id)} ·
          Class: ${esc(s.class_name||"-")} ·
          Roll: ${esc(s.roll_no||"-")}
        </span>
      </div>
    `).join("");

    [...$("searchResults").querySelectorAll(".student")]
      .forEach(el=>el.onclick=()=>showStudent(el.dataset.id));

    msg("searchMsg",
      offline
      ? "Showing saved offline records. Connect to refresh."
      : `${data.length} matching student(s). Select a student.`
    );
  }

  try{
    // First check for an exact student ID
    const exact = await supabaseClient
      .from("students")
      .select("student_id,student_name,class_name,roll_no")
      .ilike("student_id",idQuery)
      .limit(1);

    if(exact.error) throw exact.error;

    if(exact.data.length){
      displayResults(exact.data);
      return;
    }

    // If no exact ID exists, search partial ID or student name
    const safeQuery=query.replace(/[%,()]/g," ");

    const {data,error}=await supabaseClient
      .from("students")
      .select("student_id,student_name,class_name,roll_no")
      .or(`student_id.ilike.${safeQuery}%,student_name.ilike.%${safeQuery}%`)
      .order("student_name")
      .limit(30);

    if(error) throw error;

    displayResults(data);

  }catch(e){
    const c=cacheRead();

    // Give exact ID priority in offline search too
    const exact=c.students.filter(
      s=>(s.student_id||"").toUpperCase()===idQuery
    );

    if(exact.length){
      displayResults(exact,true);
      return;
    }

    const matches=c.students.filter(s=>
      (s.student_id||"").toUpperCase().startsWith(idQuery) ||
      (s.student_name||"").toLowerCase().includes(query.toLowerCase())
    ).slice(0,30);

    if(matches.length){
      displayResults(matches,true);
    }else{
      $("searchResults").innerHTML="";
      msg("searchMsg",
        "Could not search online and no matching saved record was found.",
        true
      );
    }
  }
}
