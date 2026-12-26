self.onmessage = event => {
  try {
    const {f,rules,size,locks,guide,expert}=event.data;
    self.postMessage(rankedBuilds(f,rules,size,locks,expertScorer(f,expert),guide));
  } catch(error){self.postMessage({error:error.message});}
};
