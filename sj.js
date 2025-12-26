class NineBoardGo {
    constructor(){
        this.size = 9;
        this.cellSize = 50;
        this.board = Array(this.size).fill().map(()=>Array(this.size).fill(0));
        this.currentPlayer = 1;
        this.gameHistory = [];
        this.consecutivePasses = 0;
        this.aiEnabled = true;
        this.gameOver = false;

        this.canvas = document.getElementById('board');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.addEventListener('click', e => this.handleClick(e));

        this.drawBoard();
        this.updateStatus();
    }

    drawBoard(){
        const ctx=this.ctx;
        ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
        ctx.fillStyle="#f9f2e7";
        ctx.fillRect(0,0,this.canvas.width,this.canvas.height);

        // 棋盤線
        for(let i=0;i<this.size;i++){
            ctx.beginPath();
            ctx.moveTo(this.cellSize/2, this.cellSize/2 + i*this.cellSize);
            ctx.lineTo(this.cellSize/2 + (this.size-1)*this.cellSize, this.cellSize/2 + i*this.cellSize);
            ctx.strokeStyle="#333";
            ctx.lineWidth=1.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(this.cellSize/2 + i*this.cellSize, this.cellSize/2);
            ctx.lineTo(this.cellSize/2 + i*this.cellSize, this.cellSize/2 + (this.size-1)*this.cellSize);
            ctx.stroke();
        }

        // 星位
        const stars=[2,6];
        for(let r of stars){
            for(let c of stars){
                ctx.beginPath();
                ctx.arc(this.cellSize/2 + c*this.cellSize, this.cellSize/2 + r*this.cellSize,4,0,2*Math.PI);
                ctx.fillStyle="#333";
                ctx.fill();
            }
        }

        // 棋子
        for(let r=0;r<this.size;r++){
            for(let c=0;c<this.size;c++){
                if(this.board[r][c]!==0){
                    this.drawStone(r,c,this.board[r][c]);
                }
            }
        }
    }

    drawStone(r,c,player){
        const ctx=this.ctx;
        ctx.beginPath();
        ctx.arc(this.cellSize/2 + c*this.cellSize, this.cellSize/2 + r*this.cellSize, this.cellSize/2-4, 0, 2*Math.PI);
        ctx.fillStyle = player===1?"#000":"#fff";
        ctx.shadowColor="rgba(0,0,0,0.3)";
        ctx.shadowBlur=4;
        ctx.fill();
        ctx.strokeStyle="#333";
        ctx.stroke();
        ctx.shadowBlur=0;
    }

    handleClick(e){
        if(this.currentPlayer!==1 || this.gameOver) return;
        const rect=this.canvas.getBoundingClientRect();
        const x=e.clientX-rect.left;
        const y=e.clientY-rect.top;
        const col=Math.round((x-this.cellSize/2)/this.cellSize);
        const row=Math.round((y-this.cellSize/2)/this.cellSize);
        if(this.isValidMoveForPlayer(row,col,this.currentPlayer)){
            this.makeMove(row,col,this.currentPlayer);
            this.consecutivePasses=0;
            document.getElementById('passCount').textContent='0';
            if(!this.checkEndGame() && this.aiEnabled){
                setTimeout(()=>this.aiMove(),300);
            }
        }
    }

    isValidMoveForPlayer(r,c,player){
        if(r<0||r>=this.size||c<0||c>=this.size) return false;
        if(this.board[r][c]!==0) return false;
        const temp=this.board.map(row=>[...row]);
        temp[r][c]=player;
        return this.hasLiberties(temp,r,c,player);
    }

    hasLiberties(board,r,c,player){
        const visited=Array(this.size).fill().map(()=>Array(this.size).fill(false));
        const stack=[[r,c]]; let hasLib=false;
        const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
        while(stack.length){
            const [x,y]=stack.pop();
            if(visited[x][y]) continue;
            visited[x][y]=true;
            for(let [dx,dy] of dirs){
                const nx=x+dx,ny=y+dy;
                if(nx<0||nx>=this.size||ny<0||ny>=this.size) continue;
                if(board[nx][ny]===0) hasLib=true;
                if(board[nx][ny]===player && !visited[nx][ny]) stack.push([nx,ny]);
            }
        }
        return hasLib;
    }

    makeMove(r,c,player){
        this.board[r][c]=player;
        this.gameHistory.push({r,c,player});
        this.removeCaptured(r,c,player);
        this.currentPlayer=-player;
        this.drawBoard();
        this.updateScores();
        this.updateStatus();
    }

    removeCaptured(r,c,player){
        const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
        const opponent=-player;
        for(let [dx,dy] of dirs){
            const nx=r+dx,ny=c+dy;
            if(nx<0||nx>=this.size||ny<0||ny>=this.size) continue;
            if(this.board[nx][ny]===opponent && !this.hasLiberties(this.board,nx,ny,opponent)){
                this.removeGroup(nx,ny,opponent);
            }
        }
    }

    removeGroup(r,c,player){
        const stack=[[r,c]];
        while(stack.length){
            const [x,y]=stack.pop();
            if(this.board[x][y]!==player) continue;
            this.board[x][y]=0;
            const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
            for(let [dx,dy] of dirs){
                const nx=x+dx,ny=y+dy;
                if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size) stack.push([nx,ny]);
            }
        }
    }

    aiMove(){
        if(this.currentPlayer!==-1 || this.gameOver) return;
        let bestScore=-Infinity, bestMove=null;
        for(let r=0;r<this.size;r++){
            for(let c=0;c<this.size;c++){
                if(this.isValidMoveForPlayer(r,c,-1)){
                    const score=this.evaluateMove(r,c);
                    if(score>bestScore){ bestScore=score; bestMove={r,c}; }
                }
            }
        }
        if(bestMove) this.makeMove(bestMove.r,bestMove.c,-1); else this.pass();
        this.checkEndGame();
    }

    evaluateMove(r,c){
        let score=0;
        const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
        const temp=this.board.map(row=>[...row]);
        temp[r][c]=-1;
        for(let [dx,dy] of dirs){
            const nx=r+dx,ny=c+dy;
            if(nx<0||nx>=this.size||ny<0||ny>=this.size) continue;
            if(temp[nx][ny]===1 && !this.hasLiberties(temp,nx,ny,1)) score+=10;
            if(temp[nx][ny]===-1 && !this.hasLiberties(temp,nx,ny,-1)) score+=5;
        }
        if((r===2||r===6)&&(c===2||c===6)) score+=3;
        let emptyCount=0;
        for(let [dx,dy] of dirs){ const nx=r+dx,ny=c+dy;if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size&&temp[nx][ny]===0) emptyCount++; }
        score+=emptyCount;
        return score;
    }

    pass(){
        this.consecutivePasses++;
        document.getElementById('passCount').textContent=this.consecutivePasses;
        this.checkEndGame();
        this.currentPlayer=-this.currentPlayer;
        this.updateStatus();
        if(this.aiEnabled && this.currentPlayer===-1) setTimeout(()=>this.aiMove(),300);
    }

    checkEndGame(){
        if(this.consecutivePasses>=2 || (!this.hasValidMoves(1) && !this.hasValidMoves(-1))){
            this.endGame();
            return true;
        }
        return false;
    }

    hasValidMoves(player){
        for(let r=0;r<this.size;r++){
            for(let c=0;c<this.size;c++){
                if(this.isValidMoveForPlayer(r,c,player)) return true;
            }
        }
        return false;
    }

    endGame(){
        this.gameOver=true;
        document.getElementById('undoBtn').disabled=true;
        document.getElementById('passBtn').disabled=true;
        let black=0, white=0;
        for(let r=0;r<this.size;r++){
            for(let c=0;c<this.size;c++){
                if(this.board[r][c]===1) black++;
                else if(this.board[r][c]===-1) white++;
            }
        }
        const winner=black>=41?'🖤 黑棋勝':'⚪ 白棋勝';
        document.getElementById('status').innerHTML=`✅ 遊戲結束！<br>${winner}<br>黑棋 ${black} : 白棋 ${white}`;
    }

    updateStatus(){
        if(this.gameOver) return;
        const playerName=this.currentPlayer===1?'🖤 黑棋':'⚪ 白棋(AI)';
        document.getElementById('status').textContent=`${playerName} 回合 - 請下子`;
    }

    updateScores(){
        let black=0, white=0;
        for(let r=0;r<this.size;r++){
            for(let c=0;c<this.size;c++){
                if(this.board[r][c]===1) black++;
                else if(this.board[r][c]===-1) white++;
            }
        }
        document.getElementById('blackScore').textContent=black;
        document.getElementById('whiteScore').textContent=white;
    }

    undoMove(){
    if(this.gameHistory.length===0 || this.gameOver) return;

    // 從最後往前找玩家的棋步，撤掉整個回合
    for(let i=this.gameHistory.length-1;i>=0;i--){
        if(this.gameHistory[i].player===1){
            // 刪掉玩家和之後所有的棋步（包含AI）
            for(let j=this.gameHistory.length-1;j>=i;j--){
                const step=this.gameHistory.pop();
                this.board[step.r][step.c]=0;
            }
            break;
        }
    }

    // 重新設定回合為玩家
    this.currentPlayer=1;
    this.consecutivePasses=0;
    document.getElementById('passBtn').textContent='讓子';
    this.gameOver=false;
    document.getElementById('undoBtn').disabled=false;
    document.getElementById('passBtn').disabled=false;

    this.drawBoard();
    this.updateScores();
    this.updateStatus();
}

}

let game;
function newGame(){ document.getElementById('passBtn').textContent='讓子'; game=new NineBoardGo(); }
function toggleAI(){ if(!game) return; game.aiEnabled=!game.aiEnabled; document.querySelector('button:last-child').textContent=game.aiEnabled?'AI開關 (開)':'AI開關 (關)'; }
window.onload=()=>newGame();







