// A step targets text labels in the figure. Simultaneous labels share one step.
export const steps={};
function trace(id,...frames){
 steps[id]=frames.map(frame=>{
  const [labels,caption,paths]=frame.split('|');
  return [labels.split(' ').map(Number),caption,paths?.split(' ').map(Number)];
 });
}
trace(3,'2|Split the address into tag, set index and offset.','4 6 8 10|One set index selects a candidate in every way.','13|Compare valid tags in parallel.','15 16|Only the matching way supplies data on a hit.');
trace(5,'15|The first add computes x5 in EX.','21|The subtract consumes that value through forwarding.','27 32|The load calculates its address as the next add decodes.','28 33|Data arrives at the end of MEM. The consumer waits.','34|Forward x7 into the next EX stage.');
trace(7,'3 15|Changing D0 also changes the parity of the first stripe.','18|Read old D0 and P0. XOR away the old contribution.','20|XOR in the new value and write both data and parity.');
trace(9,'8|DMA fills input buffer A.','9 13|The DSP uses A while DMA fills B.','10 14 18|Reuse input A while the DSP consumes B and the earlier output drains.','11 15 19|The two input buffers trade roles again.');
trace(11,'2|The head flit enters the router.','4 6|Virtual channels separate the waiting packets.','8|An eligible input wins the crossbar output.','10|Forward the flit if the downstream buffer has credit.');
trace(13,'13|The first vector element arrives.','18|Multiply element zero while later elements are still arriving.','24|Forward the first product into the adder.','30|Store element zero before the entire vector has completed.');
trace(15,'7 8 9 10|One wide instruction issues operations from different iterations.','12 13 14 15|Follow the multiply of iteration i in the next bundle.','17 18 19 20|The add for i now occupies the FP add slot.');
trace(19,'2|Unpack signs, exponents and significands.','4|Keep the full product.','6|Align the addend with that product.','8|Accumulate before rounding.','10|Normalize and round the final result once.');
trace(23,'2|Separate the page number from the offset.','4 6|Assume a miss in both translation caches.','8|Read the highest-level entry.','10|Use the returned base to find the next table.','12|Continue with the next part of the virtual page number.','14|The leaf supplies the physical frame and permissions.');
trace(35,'9|Open the row in bank 0.','10 12|While bank 0 serves its read, a different bank can open its row.','11 13|The two banks use the shared data bus at different times.','14|Close the second row when switching to a different one.');
trace(36,'1 2|The index chooses one set. Keep the tag and byte offset for later.','3 4|Read the selected tags and candidate data together.|0 1 2','5|Check each valid tag against the requested tag.|3','6|The winning way and offset select the requested word.|5 7','7|On a hit the selected bytes return to the core.|4');
trace(37,'1|A load requests a line absent from this cache.','2 3|Allocate a miss-status holding register for this block.|0','4|Send the request to the next level.|1','6|Independent hits can finish while the miss remains outstanding.|2','8 9|Match the returning line to its MSHR and wake the waiting load.|3');
trace(38,'4 5|Seven index bits select one of 128 sets.','8 10 12 14|The same set index addresses all four ways.|0 1 2 3','2 3|Compare the 35-bit tag against the valid candidates.','6 7|Six offset bits select a byte from the matching line.');
trace(39,'1 2|The load needs word C.','3|The cache misses and requests a wrapped refill.','5|Word C returns first.','6 7|Resume the load as the remaining words fill the line.');
trace(41,'1|Split the virtual address at the page boundary.','3|Search the TLB for the virtual page number.','10|On a permitted hit, bypass the page walk.|3','7|Combine the cached frame number with the unchanged offset.');
trace(43,'1|The guest process supplies a virtual address.','7 3|Guest page tables translate it to guest physical memory.','8 5|Nested page tables locate the host frame.');
trace(44,'1|A guest driver submits a request.','3|The virtual device queues it.','5|The hypervisor checks and maps the request.','7|The device performs DMA within its allowed mapping.','9|The completion is reported back to the guest.');
trace(48,'2|The load produces F2.','4|The add needs F2 and the earlier version of F6.','6|The multiply consumes the add result in F4.','10|The store waits for F8. Renaming alone cannot shorten this chain.');
trace(52,'2 4|Example: PC bits 1010 and global history 0011.','6|XOR gives 1001, or index 9.','7|Suppose counter 9 holds binary 10.','9|Its high bit predicts taken.','11|If the outcome is not taken, decrement 10 to 01.');
trace(54,'2 5|Issue an add and assign its result a tag.','18|A reservation station records values or pending tags.','34|The adder starts when both operands and the unit are ready.','43|Broadcast the result and its tag on the common data bus.','23 8|Waiting stations capture matching data. The register file checks the current tag.');
trace(55,'3 8|The load owns t1. The add waits for that tag.','5 10|Broadcast t1 and wake the add.','11 13|The add executes while the multiply waits for t2.','15 16|The add result wakes the multiply.');
trace(56,'2|Reserve reorder buffer entries in program order.','6 8|An operation can complete before an older one.','13 14|The load at the head can retire.','17 19|The branch resolves to a different path.','21 25|Discard younger wrong-path operations before they commit.');
trace(61,...Array.from({length:5},(_,i)=>[3,11,19,27].map(x=>x+i).join(' ')+'|Cycle '+i+': the four lanes issue elements '+(i*4)+' through '+(i*4+3)+'.'));
trace(62,'4 6 8 10 12 14 16 18|The first group distributes elements 0–7.','20 21 22 23 24 25 26 27|Each lane advances by eight positions.','29 30 31 32 33 34 35 36|The last group completes the 24-element vector.');
trace(64,'4 6 8 10 12 14 16 18|Eight distinct banks can serve the batch in one cycle.','20 21 22 23 24 25 26 27|Four banks each receive two requests. At least two cycles are needed.','29 30 31 32 33 34 35 36|Banks 0 and 4 each receive four requests. At least four cycles are needed.');
trace(65,'3 12|Lane 0 pairs a0 with b0.','20|One opcode instructs all enabled lanes to add.','22 23 24 25 26|Five active lanes deliver results together.','27 28 29|The other lanes follow the instruction’s mask policy.');
trace(67,'3 5|Registers and shared memory limit resident work.','9|One warp waits on a dependency.','7 11 13|Other resident warps may have ready operations.','15|The scheduler chooses an eligible warp.','17 19|Dispatch to the pipeline required by that instruction.');
trace(69,'2 36|Adjacent addresses fit in one aligned segment in this example.','19|Only the first four lanes remain active.','21 23 25 27|The four addresses are 64 bytes apart.','38|With 32-byte segments, these accesses touch four segments.');
trace(76,'2 4 5|A clean read with no sharers can receive Exclusive.','6 8 9|The owner writes silently and becomes Modified.','10 12 13|Another reader requests the line. Both caches end up Shared.','14 16 17|A writer must invalidate the other copies to own the line.','18 20 21|From the other sharer’s perspective the line becomes Invalid.');
trace(77,'7 9 22|A reads the clean line and obtains Exclusive.','11 13 24|B reads the same block. A downgrades and B receives Shared.','15 17 26|A obtains permission to write and invalidates B.','19 21 28|B reads again and receives the new value from A.');
trace(78,'3|The requester asks for write permission.','8 9|The home node finds the other copies and sends invalidations.','14 15|Sharers invalidate their copies and acknowledge.','10 11|The directory accounts for the acknowledgments and grants ownership.','6|The requester can now write.');
trace(80,'2|Load-reserved establishes a reservation.','4|Another core writes the monitored location.','6|The reservation is lost.','8|The conditional store fails. Retry from a fresh load.');
trace(82,'3 10|Each core buffers its own store.','5 12|Each core loads a different address before the peer’s store becomes visible.','6 13|Both loads can return zero on a model permitting this reordering.');
trace(85,'3 7|A core on socket 0 misses its local private cache.','8 10|A local page can be served by this socket’s memory controller.','17 18 20|A remote page requires an inter-socket request.');
trace(89,'2 6 10 14|Partition the input into shards.','4 8 12 16|Mappers produce intermediate key-value pairs.','24|Route every key to its assigned reducer.','18 20 22|Reducers consume their partitions.','25|The job waits for its last required output.');
trace(90,'3 8 13|The mappers start together, but one shard takes longer.','6 11|Most workers finish. Their results alone cannot complete the job.','15 16|The final reducer determines completion time.');
trace(102,'2 4|Bring an activation tile and a weight tile close to the array.','6|Reuse each input across several multiply-accumulates.','8|Retain partial sums locally across reduction steps.');
trace(103,'11 12 2|A0k and Bk0 contribute to C00.','2 3 4|The same activation feeds the entire first row.','2 5 8|The same weight feeds the first column.','2 3 4 5 6 7 8 9 10|Each of the nine outputs receives one product for this k.');
trace(105,'2 4|The host submits commands and tensors.','6 8|Control dispatches work from the instruction buffer.','13 15|Weights stream through a FIFO.','19 17|Activations from the unified buffer meet the weights in the array.','24|Accumulators hold partial sums.','26 19|The activation unit writes results back to the buffer.');
trace(106,...Array.from({length:7},(_,t)=>Array.from({length:16},(_,j)=>j).filter(j=>Math.floor(j/4)+j%4===t).map(j=>j+2).join(' ')+'|Cycle '+t+': cells on diagonal '+t+' receive their first matching pair. Earlier cells can continue accumulating.'));
trace(107,'2 4|The first two stages accept a new item every cycle.','6|Rank needs two cycles per item. Its input queue starts to fill.','12|A full queue pushes back on upstream producers.','8 10|The last stages see at most one item every two cycles.');
trace(110,'2 5 8 11|Each replica computes a local gradient.','4 7 10 13|Reduce-scatter distributes reduced shards among the replicas.','14|All-gather restores the full reduced gradient on each replica.');
trace(114,'2 3 4|At peak, one trillion operations would take 10 ms.','5 6 7|The measured kernel takes twice as long.','8 9 10|Transfers and queueing bring the request to 50 ms.');

// Route indices refer to the drawn connectors, excluding marker definitions.
const routes={
 3:[null,[0],[1,2,3,4],[5]],11:[null,[0],[1],[3]],
 19:[null,[0],[1],[2],[3]],23:[null,[0,1],[2],[3],[4],[5]],
 39:[null,[0],[1],[2,4]],43:[null,[0],[1]],44:[null,[0],[1],[2],[3]],
 52:[null,[0],[1],[4],[2,3]],
 54:[[11],[15],[19],[23,21],[26,28]],56:[null,[0,1,2],[3]],
 67:[null,null,null,[0],[4]],85:[null,[1,2],[0]],
 89:[null,[0,4,8,12],[1,6,11,13,14,15],null,[16]],
 102:[null,[0,1],[2]],105:[[0],[1,2],[3],[4,5],[6],[7,8]],
 107:[[0],[1],[4],[2,3]]
};
for(const [id,frames] of Object.entries(routes))frames.forEach((paths,i)=>{if(paths)steps[id][i][2]=paths});

trace(115,'1 3|Follow the index to a note about locality.|0','7|Use the idea to explain loop order.|1','5|Reuse it in a separate draft about caches.|2');
trace(116,'1 5|Turn a slow loop into a question.|0','3 5|Connect the observation to the source.|1','7 5|Point the index back to the idea.|2','9|Use the idea in a draft about loop order.|3');
trace(117,'1 3|Select a draft for publication.|0','7|Check the links before export.|1','5|A private target blocks the export.|2','7|Correct the link and validate again.|3','9|Publish the checked copy only.|4','11|The source vault stays private.');
trace(118,'1 3|Cards 12 and 13 keep their addresses.|0','5|Branch from 12 by adding card 12a.|1','7|Cross-reference card 37 without moving it.|2');
trace(119,'5|Store the request before notification.|0','9|Acknowledge it after handling the task.|1','7|Preserve the idea in a linked note.|2','11|Find the note again through the index.|3');
trace(120,'4|Agent 1 searches for relevant notes.|0','5|Delegate a focused task if needed.|1','6|Agent 2 returns its findings.|2','7|Agent 1 validates and returns the draft.|3');
