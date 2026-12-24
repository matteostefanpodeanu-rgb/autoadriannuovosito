function fallback(car) {
  const name = `${car.brand} ${car.model}`;
  const km = Number(car.km).toLocaleString('it-IT');
  const fuel = car.fuel && car.fuel !== 'Non specificato' ? ` con alimentazione ${car.fuel.toLowerCase()}` : '';
  const work = car.work_notes ? ` Tra gli interventi segnalati figurano ${car.work_notes.replace(/[.!?]+$/, '')}.` : '';
  return `Scopri ${name}, anno ${car.year}${fuel}, proposta con ${km} km. Una scelta da valutare da vicino per apprezzarne stile e caratteristiche. Prezzo richiesto ${Number(car.price).toLocaleString('it-IT')} €.${work} Contatta AutoAdrianMotors per informazioni e per organizzare una visita.`;
}

export async function makeCarCopy(env, car) {
  if (env.AI) {
    try {
      const result = await env.AI.run(env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [
          {role:'system', content:'Sei il copywriter italiano di AutoAdrianMotors. Scrivi una descrizione convincente e professionale per un annuncio di auto usata, 70-110 parole. Usa solo i dati forniti. Non inventare dotazioni, condizioni, garanzie, interventi, prestazioni o caratteristiche. Cita prezzo, anno, km e alimentazione se disponibili. Descrivi i lavori solo se indicati. Concludi con un invito a contattare il concessionario. Restituisci un oggetto JSON con il solo campo description.'},
          {role:'user', content:JSON.stringify({brand:car.brand,model:car.model,year:car.year,fuel:car.fuel,gear:car.gear,category:car.category,price:car.price,km:car.km,work_notes:car.work_notes})}
        ],
        response_format:{type:'json_schema',json_schema:{type:'object',additionalProperties:false,properties:{description:{type:'string'}},required:['description']}},
        max_tokens:350
      });
      const response = typeof result?.response === 'string' ? JSON.parse(result.response) : result?.response;
      if (typeof response?.description === 'string' && response.description.trim().length >= 40) return response.description.trim().slice(0,2000);
    } catch (error) { console.error('Car copy generation unavailable', error); }
  }
  return fallback(car).slice(0,2000);
}
